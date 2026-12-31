'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { Prisma } from '@prisma/client';
import { calculateLineTax, calculateInvoiceTotals } from '@/lib/engines/tax-engine';
import { postInvoiceJournal } from '@/lib/engines/accounting-engine';

export interface FinalizeInvoiceInput {
  partyId: string;
  siteId?: string | null;
  billingFrom: Date | string;
  billingTo: Date | string;
  docType: 'TAX_INVOICE' | 'BILL_OF_SUPPLY' | 'ESTIMATE';
  taxMode: 'EXCLUSIVE' | 'INCLUSIVE' | 'EXEMPT';
  wholeBillGstOverride?: number | null;
  isInterState: boolean;
  notes?: string | null;
  dispatchType?: string | null;
  vehicleNo?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  lines: {
    section: 'RENTAL' | 'TRANSPORT' | 'HAMALI' | 'DAMAGE' | 'SHORTAGE' | 'DEPOSIT_ADJUST';
    itemId?: string | null;
    description: string;
    hsnSacCode: string;
    qty: number;
    days: number;
    rate: number;
    taxableAmount: number;
    appliedGstPct: number;
  }[];
}

export async function finalizeInvoiceAction(data: FinalizeInvoiceInput) {
  try {
    if (!data.partyId) {
      throw new Error('Contractor must be selected for billing.');
    }
    if (!data.lines || data.lines.length === 0) {
      throw new Error('At least one invoice line item is required.');
    }

    const party = await prisma.party.findUniqueOrThrow({
      where: { id: data.partyId },
    });

    const settings = await getCompanySettings();
    const invPrefix = settings?.invoicePrefix || 'INV-';
    const count = await prisma.invoice.count();
    const year = new Date().getFullYear();
    const invoiceNo = `${invPrefix}${year}-${String(count + 1).padStart(4, '0')}`;

    const computedLines = data.lines.map((l) => {
      const taxCalc = calculateLineTax({
        grossOrTaxableAmount: l.taxableAmount,
        gstRate: l.appliedGstPct,
        taxMode: data.taxMode,
        isInterState: data.isInterState,
      });

      return {
        ...l,
        ...taxCalc,
      };
    });

    const totals = calculateInvoiceTotals(computedLines);

    // Atomic transaction: Create Invoice, InvoiceLines, JournalEntry + JournalLines
    const invoice = await prisma.$transaction(async (tx) => {
      const createdInvoice = await tx.invoice.create({
        data: {
          invoiceNo,
          docType: data.docType,
          taxMode: data.taxMode,
          wholeBillGstOverride: data.wholeBillGstOverride ? new Prisma.Decimal(data.wholeBillGstOverride) : null,
          partyId: data.partyId,
          siteId: data.siteId || null,
          billingFrom: new Date(data.billingFrom),
          billingTo: new Date(data.billingTo),
          isInterState: data.isInterState,
          subtotal: new Prisma.Decimal(totals.subtotal.toString()),
          totalCgst: new Prisma.Decimal(totals.totalCgst.toString()),
          totalSgst: new Prisma.Decimal(totals.totalSgst.toString()),
          totalIgst: new Prisma.Decimal(totals.totalIgst.toString()),
          roundOff: new Prisma.Decimal(totals.roundOff.toString()),
          grandTotal: new Prisma.Decimal(totals.grandTotal.toString()),
          paidAmount: new Prisma.Decimal(0),
          status: 'UNPAID',
          notes: data.notes || null,
          dispatchType: data.dispatchType || 'OUTWARD',
          vehicleNo: data.vehicleNo || null,
          driverName: data.driverName || null,
          driverPhone: data.driverPhone || null,
          lines: {
            create: computedLines.map((l) => ({
              section: l.section,
              itemId: l.itemId || null,
              description: l.description,
              hsnSacCode: l.hsnSacCode,
              qty: new Prisma.Decimal(l.qty),
              days: l.days,
              rate: new Prisma.Decimal(l.rate),
              taxableAmount: new Prisma.Decimal(l.taxableAmount.toString()),
              appliedGstPct: new Prisma.Decimal(l.gstPct.toString()),
              cgstAmount: new Prisma.Decimal(l.cgstAmount.toString()),
              sgstAmount: new Prisma.Decimal(l.sgstAmount.toString()),
              igstAmount: new Prisma.Decimal(l.igstAmount.toString()),
              lineTotal: new Prisma.Decimal(l.lineTotal.toString()),
            })),
          },
        },
      });

      // Post Balanced Double-Entry Journal Entry
      await postInvoiceJournal(tx, createdInvoice.id);

      // Advance lastBilledDate on active rental batches for this party and site
      const billedItemIds = computedLines.filter((l) => l.itemId).map((l) => l.itemId!);
      if (billedItemIds.length > 0) {
        await tx.rentalBatch.updateMany({
          where: {
            partyId: data.partyId,
            ...(data.siteId ? { siteId: data.siteId } : {}),
            itemId: { in: billedItemIds },
            status: 'ACTIVE',
          },
          data: {
            lastBilledDate: new Date(data.billingTo),
          },
        });
      }

      // Audit Log
      await tx.auditLog.create({
        data: {
          action: 'INVOICE',
          entityType: 'INVOICE',
          entityId: createdInvoice.id,
          summary: `Finalized ${data.docType} ${createdInvoice.invoiceNo} for ₹${totals.grandTotal.toFixed(2)} to ${party.name}`,
          afterJson: JSON.stringify(createdInvoice),
        },
      });

      return createdInvoice;
    });

    revalidatePath('/');
    revalidatePath('/invoices');
    revalidatePath('/billing');
    revalidatePath('/ledgers');
    return { success: true, invoice };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to finalize invoice.' };
  }
}

export interface UpdateInvoiceInput {
  invoiceId: string;
  partyId?: string;
  siteId?: string | null;
  billingFrom: Date | string;
  billingTo: Date | string;
  docType: 'TAX_INVOICE' | 'BILL_OF_SUPPLY' | 'ESTIMATE';
  taxMode: 'EXCLUSIVE' | 'INCLUSIVE' | 'EXEMPT';
  notes?: string | null;
  isInterState: boolean;
  status?: 'UNPAID' | 'PARTIAL' | 'PAID';
  paidAmount?: number;
  lines: {
    section: 'RENTAL' | 'TRANSPORT' | 'HAMALI' | 'DAMAGE' | 'SHORTAGE' | 'DEPOSIT_ADJUST';
    itemId?: string | null;
    description: string;
    hsnSacCode: string;
    qty: number;
    days: number;
    rate: number;
    taxableAmount: number;
    appliedGstPct: number;
  }[];
}

export async function updateInvoiceAction(data: UpdateInvoiceInput) {
  try {
    const existing = await prisma.invoice.findUniqueOrThrow({
      where: { id: data.invoiceId },
      include: { party: true },
    });

    if (!data.lines || data.lines.length === 0) {
      throw new Error('At least one line item is required.');
    }

    const computedLines = data.lines.map((l) => {
      const taxCalc = calculateLineTax({
        grossOrTaxableAmount: l.taxableAmount,
        gstRate: l.appliedGstPct,
        taxMode: data.taxMode,
        isInterState: data.isInterState,
      });

      return {
        ...l,
        ...taxCalc,
      };
    });

    const totals = calculateInvoiceTotals(computedLines);

    const invoice = await prisma.$transaction(async (tx) => {
      // 1. Delete existing invoice lines
      await tx.invoiceLine.deleteMany({
        where: { invoiceId: data.invoiceId },
      });

      // 2. Delete existing journal entries for this invoice
      await tx.journalEntry.deleteMany({
        where: {
          referenceType: 'INVOICE',
          referenceId: data.invoiceId,
        },
      });

      let finalStatus = data.status || existing.status;
      let finalPaid = data.paidAmount !== undefined ? new Prisma.Decimal(data.paidAmount) : existing.paidAmount;

      if (data.status === 'PAID') {
        finalPaid = new Prisma.Decimal(totals.grandTotal.toString());
      } else if (data.status === 'UNPAID') {
        finalPaid = new Prisma.Decimal(0);
      } else if (data.status === 'PARTIAL' && data.paidAmount === undefined && parseFloat(existing.paidAmount.toString()) === 0) {
        finalPaid = new Prisma.Decimal((parseFloat(totals.grandTotal.toString()) / 2).toFixed(2));
      }

      // 3. Update Invoice Header and recreate lines
      const updated = await tx.invoice.update({
        where: { id: data.invoiceId },
        data: {
          docType: data.docType,
          taxMode: data.taxMode,
          partyId: data.partyId || existing.partyId,
          siteId: data.siteId !== undefined ? data.siteId : existing.siteId,
          billingFrom: new Date(data.billingFrom),
          billingTo: new Date(data.billingTo),
          isInterState: data.isInterState,
          subtotal: new Prisma.Decimal(totals.subtotal.toString()),
          totalCgst: new Prisma.Decimal(totals.totalCgst.toString()),
          totalSgst: new Prisma.Decimal(totals.totalSgst.toString()),
          totalIgst: new Prisma.Decimal(totals.totalIgst.toString()),
          roundOff: new Prisma.Decimal(totals.roundOff.toString()),
          grandTotal: new Prisma.Decimal(totals.grandTotal.toString()),
          paidAmount: finalPaid,
          status: finalStatus,
          notes: data.notes !== undefined ? data.notes : existing.notes,
          lines: {
            create: computedLines.map((l) => ({
              section: l.section,
              itemId: l.itemId || null,
              description: l.description,
              hsnSacCode: l.hsnSacCode,
              qty: new Prisma.Decimal(l.qty),
              days: l.days,
              rate: new Prisma.Decimal(l.rate),
              taxableAmount: new Prisma.Decimal(l.taxableAmount.toString()),
              appliedGstPct: new Prisma.Decimal(l.gstPct.toString()),
              cgstAmount: new Prisma.Decimal(l.cgstAmount.toString()),
              sgstAmount: new Prisma.Decimal(l.sgstAmount.toString()),
              igstAmount: new Prisma.Decimal(l.igstAmount.toString()),
              lineTotal: new Prisma.Decimal(l.lineTotal.toString()),
            })),
          },
        },
        include: { lines: true, party: true },
      });

      // 4. Re-post balanced double-entry Journal Entry to General Ledger
      await postInvoiceJournal(tx, updated.id);

      // 5. Audit Log
      await tx.auditLog.create({
        data: {
          action: 'UPDATE',
          entityType: 'INVOICE',
          entityId: updated.id,
          summary: `Updated Tax Invoice ${updated.invoiceNo} (New Grand Total: ₹${totals.grandTotal.toFixed(2)}) for ${updated.party.name}`,
          afterJson: JSON.stringify(updated),
        },
      });

      return updated;
    });

    revalidatePath('/');
    revalidatePath('/invoices');
    revalidatePath('/billing');
    revalidatePath('/ledgers');
    revalidatePath('/gst');
    return { success: true, invoice };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update invoice.' };
  }
}

