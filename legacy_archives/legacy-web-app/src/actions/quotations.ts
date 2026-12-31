'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { Prisma } from '@prisma/client';
import { calculateLineTax, calculateInvoiceTotals } from '@/lib/engines/tax-engine';
import { postInvoiceJournal } from '@/lib/engines/accounting-engine';

export async function createQuotationAction(data: {
  partyId: string;
  siteId?: string | null;
  date: Date | string;
  validUntil?: Date | string | null;
  transportFee?: number;
  cautionDeposit?: number;
  notes?: string | null;
  lines: {
    itemId: string;
    qty: number;
    agreedDailyRate: number;
    agreedMonthlyRate: number;
    minRentalDays?: number;
  }[];
}) {
  try {
    const count = await prisma.quotation.count();
    const year = new Date().getFullYear();
    const quoteNumber = `QT-${year}-${String(count + 1).padStart(4, '0')}`;

    const quotation = await prisma.quotation.create({
      data: {
        quoteNumber,
        partyId: data.partyId,
        siteId: data.siteId || null,
        date: new Date(data.date),
        validUntil: data.validUntil ? new Date(data.validUntil) : null,
        transportFee: new Prisma.Decimal(data.transportFee || 0),
        cautionDeposit: new Prisma.Decimal(data.cautionDeposit || 0),
        status: 'ACTIVE',
        notes: data.notes || null,
        lines: {
          create: data.lines.map((l) => ({
            itemId: l.itemId,
            qty: l.qty,
            agreedDailyRate: new Prisma.Decimal(l.agreedDailyRate),
            agreedMonthlyRate: new Prisma.Decimal(l.agreedMonthlyRate),
            minRentalDays: l.minRentalDays || 15,
          })),
        },
      },
      include: { lines: true },
    });

    revalidatePath('/quotations');
    return { success: true, quotation };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create quotation.' };
  }
}

export async function updateQuotationAction(data: {
  id: string;
  partyId: string;
  siteId?: string | null;
  date: Date | string;
  validUntil?: Date | string | null;
  transportFee?: number;
  cautionDeposit?: number;
  status?: string;
  notes?: string | null;
  lines: {
    itemId: string;
    qty: number;
    agreedDailyRate: number;
    agreedMonthlyRate: number;
    minRentalDays?: number;
  }[];
}) {
  try {
    const quotation = await prisma.$transaction(async (tx) => {
      // Delete existing lines
      await tx.quotationLine.deleteMany({
        where: { quotationId: data.id },
      });

      // Update quotation and recreate lines
      const updated = await tx.quotation.update({
        where: { id: data.id },
        data: {
          partyId: data.partyId,
          siteId: data.siteId || null,
          date: new Date(data.date),
          validUntil: data.validUntil ? new Date(data.validUntil) : null,
          transportFee: new Prisma.Decimal(data.transportFee || 0),
          cautionDeposit: new Prisma.Decimal(data.cautionDeposit || 0),
          status: data.status || 'ACTIVE',
          notes: data.notes || null,
          lines: {
            create: data.lines.map((l) => ({
              itemId: l.itemId,
              qty: l.qty,
              agreedDailyRate: new Prisma.Decimal(l.agreedDailyRate),
              agreedMonthlyRate: new Prisma.Decimal(l.agreedMonthlyRate),
              minRentalDays: l.minRentalDays || 15,
            })),
          },
        },
        include: { lines: true, party: true },
      });

      // Audit Log
      await tx.auditLog.create({
        data: {
          action: 'UPDATE',
          entityType: 'QUOTATION',
          entityId: updated.id,
          summary: `Updated Rate Quotation ${updated.quoteNumber} for ${updated.party?.name} (${data.lines.length} lines)`,
          afterJson: JSON.stringify(updated),
        },
      });

      return updated;
    });

    revalidatePath('/quotations');
    return { success: true, quotation };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update quotation.' };
  }
}

export async function confirmQuotationToInvoiceAction(data: {
  quotationId: string;
  billingFrom?: Date | string;
  billingTo?: Date | string;
  taxMode?: 'EXCLUSIVE' | 'INCLUSIVE' | 'EXEMPT';
}) {
  try {
    const quote = await prisma.quotation.findUniqueOrThrow({
      where: { id: data.quotationId },
      include: {
        party: true,
        lines: { include: { item: true } },
      },
    });

    if (quote.lines.length === 0) {
      throw new Error('Quotation has no equipment line items to bill.');
    }

    const company = await getCompanySettings();
    const isInterState = company ? quote.party.stateCode !== company.stateCode : false;
    const invPrefix = company?.invoicePrefix || 'INV-';
    const count = await prisma.invoice.count();
    const year = new Date().getFullYear();
    const invoiceNo = `${invPrefix}${year}-${String(count + 1).padStart(4, '0')}`;

    const bFrom = data.billingFrom ? new Date(data.billingFrom) : new Date(quote.date);
    const bTo = data.billingTo
      ? new Date(data.billingTo)
      : new Date(new Date(bFrom).setDate(bFrom.getDate() + 30));

    const taxMode = data.taxMode || 'EXCLUSIVE';

    // Map Quotation Lines into Invoice Lines
    const linesToProcess: any[] = quote.lines.map((ql) => {
      const days = ql.minRentalDays || 15;
      const rate = parseFloat(ql.agreedDailyRate.toString()) || 0;
      const taxable = ql.qty * days * rate;
      const appliedGstPct = 18.0;

      const taxCalc = calculateLineTax({
        grossOrTaxableAmount: taxable,
        gstRate: appliedGstPct,
        taxMode,
        isInterState,
      });

      return {
        section: 'RENTAL' as const,
        itemId: ql.itemId,
        description: `${ql.item.name} Hire (${days} Days Agmt)`,
        hsnSacCode: '997312',
        qty: new Prisma.Decimal(ql.qty),
        days,
        rate: new Prisma.Decimal(rate),
        taxableAmount: new Prisma.Decimal(taxable),
        appliedGstPct: new Prisma.Decimal(appliedGstPct),
        cgstAmount: new Prisma.Decimal(taxCalc.cgstAmount.toString()),
        sgstAmount: new Prisma.Decimal(taxCalc.sgstAmount.toString()),
        igstAmount: new Prisma.Decimal(taxCalc.igstAmount.toString()),
        lineTotal: new Prisma.Decimal(taxCalc.lineTotal.toString()),
        taxAmount: taxCalc.taxAmount,
      };
    });

    // If quotation included transport fee, add transport line
    const transportFee = parseFloat(quote.transportFee.toString()) || 0;
    if (transportFee > 0) {
      const gtaGstPct = 5.0; // GTA 5%
      const taxCalc = calculateLineTax({
        grossOrTaxableAmount: transportFee,
        gstRate: gtaGstPct,
        taxMode,
        isInterState,
      });

      linesToProcess.push({
        section: 'TRANSPORT' as const,
        itemId: null,
        description: 'Lorry Freight & Mobilization Transport (GTA)',
        hsnSacCode: '996511',
        qty: new Prisma.Decimal(1),
        days: 1,
        rate: new Prisma.Decimal(transportFee),
        taxableAmount: new Prisma.Decimal(transportFee),
        appliedGstPct: new Prisma.Decimal(gtaGstPct),
        cgstAmount: new Prisma.Decimal(taxCalc.cgstAmount.toString()),
        sgstAmount: new Prisma.Decimal(taxCalc.sgstAmount.toString()),
        igstAmount: new Prisma.Decimal(taxCalc.igstAmount.toString()),
        lineTotal: new Prisma.Decimal(taxCalc.lineTotal.toString()),
        taxAmount: taxCalc.taxAmount,
      });
    }

    const totals = calculateInvoiceTotals(linesToProcess);

    // Atomic transaction
    const invoice = await prisma.$transaction(async (tx) => {
      // 1. Create Invoice
      const createdInvoice = await tx.invoice.create({
        data: {
          invoiceNo,
          docType: 'TAX_INVOICE',
          taxMode,
          partyId: quote.partyId,
          siteId: quote.siteId || null,
          billingFrom: bFrom,
          billingTo: bTo,
          isInterState,
          subtotal: new Prisma.Decimal(totals.subtotal.toString()),
          totalCgst: new Prisma.Decimal(totals.totalCgst.toString()),
          totalSgst: new Prisma.Decimal(totals.totalSgst.toString()),
          totalIgst: new Prisma.Decimal(totals.totalIgst.toString()),
          roundOff: new Prisma.Decimal(totals.roundOff.toString()),
          grandTotal: new Prisma.Decimal(totals.grandTotal.toString()),
          paidAmount: new Prisma.Decimal(0),
          status: 'UNPAID',
          notes: `Converted from Quotation ${quote.quoteNumber}. ${quote.notes || ''}`.trim(),
          lines: {
            create: linesToProcess.map((l) => ({
              section: l.section,
              itemId: l.itemId,
              description: l.description,
              hsnSacCode: l.hsnSacCode,
              qty: l.qty,
              days: l.days,
              rate: l.rate,
              taxableAmount: l.taxableAmount,
              appliedGstPct: l.appliedGstPct,
              cgstAmount: l.cgstAmount,
              sgstAmount: l.sgstAmount,
              igstAmount: l.igstAmount,
              lineTotal: l.lineTotal,
            })),
          },
        },
      });

      // 2. Mark Quotation as CONVERTED
      await tx.quotation.update({
        where: { id: quote.id },
        data: { status: 'CONVERTED' },
      });

      // 3. Post Double-Entry Balanced Journal
      await postInvoiceJournal(tx, createdInvoice.id);

      // 4. Audit Log
      await tx.auditLog.create({
        data: {
          action: 'INVOICE',
          entityType: 'INVOICE',
          entityId: createdInvoice.id,
          summary: `Confirmed & Converted Quotation ${quote.quoteNumber} into Tax Invoice ${createdInvoice.invoiceNo} (₹${totals.grandTotal.toFixed(2)}) for ${quote.party.name}`,
          afterJson: JSON.stringify(createdInvoice),
        },
      });

      return createdInvoice;
    });

    revalidatePath('/quotations');
    revalidatePath('/invoices');
    revalidatePath('/billing');
    revalidatePath('/ledgers');
    revalidatePath('/');
    return { success: true, invoice, quoteNumber: quote.quoteNumber };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to convert quotation to invoice.' };
  }
}


