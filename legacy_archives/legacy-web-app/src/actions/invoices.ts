'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { postCreditDebitNoteJournal, createJournalEntry } from '@/lib/engines/accounting-engine';

export interface UpdateInvoicePaymentStatusInput {
  invoiceId: string;
  status: 'UNPAID' | 'PARTIAL' | 'PAID';
  paidAmount?: number;
  paymentMode?: 'CASH' | 'UPI' | 'NEFT_RTGS' | 'CHEQUE' | 'DEPOSIT_ADJUST';
  date?: Date | string;
  referenceNo?: string | null;
  notes?: string | null;
}

export async function updateInvoicePaymentStatusAction(data: UpdateInvoicePaymentStatusInput) {
  try {
    const invoice = await prisma.invoice.findUniqueOrThrow({
      where: { id: data.invoiceId },
      include: { party: true },
    });

    const grandTotalNum = parseFloat(invoice.grandTotal.toString());
    const currentPaidNum = parseFloat(invoice.paidAmount.toString());

    let targetPaid = currentPaidNum;
    if (data.status === 'PAID') {
      targetPaid = data.paidAmount !== undefined && data.paidAmount > 0 ? data.paidAmount : grandTotalNum;
    } else if (data.status === 'UNPAID') {
      targetPaid = 0;
    } else if (data.status === 'PARTIAL') {
      targetPaid = data.paidAmount !== undefined ? data.paidAmount : (currentPaidNum > 0 ? currentPaidNum : Math.round(grandTotalNum / 2));
    }

    const deltaAmount = Math.round((targetPaid - currentPaidNum) * 100) / 100;

    await prisma.$transaction(async (tx) => {
      // 1. Update invoice status and paidAmount
      await tx.invoice.update({
        where: { id: data.invoiceId },
        data: {
          paidAmount: new Prisma.Decimal(targetPaid.toFixed(2)),
          status: data.status,
        },
      });

      // 2. If additional payment is being recorded (deltaAmount > 0), create a Receipt Voucher and post Journal Entry
      if (deltaAmount > 0) {
        const count = await tx.voucher.count();
        const voucherNo = `RCT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
        const paymentMode = data.paymentMode || 'UPI';

        const voucher = await tx.voucher.create({
          data: {
            voucherNo,
            voucherType: 'RECEIPT',
            paymentMode,
            partyId: invoice.partyId,
            invoiceId: invoice.id,
            amount: new Prisma.Decimal(deltaAmount.toFixed(2)),
            date: data.date ? new Date(data.date) : new Date(),
            referenceNo: data.referenceNo || `Direct Settlement against ${invoice.invoiceNo}`,
            notes: data.notes || `Payment status changed to ${data.status} for ${invoice.invoiceNo}`,
            chequeStatus: paymentMode === 'CHEQUE' ? 'CLEARED' : null,
          },
        });

        // Post Journal Entry for the receipt: Debit Cash/Bank, Credit Debtors (AR)
        const accounts = await tx.account.findMany();
        const getAcctId = (code: string) => accounts.find((a) => a.code === code)!.id;

        const cashAcctId = getAcctId('1010');
        const bankAcctId = getAcctId('1020');
        const arAcctId = getAcctId('1030');
        const depositAcctId = getAcctId('2020');

        let debitAcctId = bankAcctId;
        if (paymentMode === 'CASH') debitAcctId = cashAcctId;
        else if (paymentMode === 'DEPOSIT_ADJUST') debitAcctId = depositAcctId;

        const decAmount = new Prisma.Decimal(deltaAmount.toFixed(2));
        await createJournalEntry(tx, {
          entryNumber: `JV-${voucher.voucherNo}`,
          date: voucher.date,
          narration: `Payment received (${paymentMode}) for ${invoice.invoiceNo} from ${invoice.party?.name || 'Customer'}`,
          referenceType: 'VOUCHER',
          referenceId: voucher.id,
          lines: [
            { accountId: debitAcctId, debit: decAmount, credit: new Prisma.Decimal(0), partyId: invoice.partyId },
            { accountId: arAcctId, debit: new Prisma.Decimal(0), credit: decAmount, partyId: invoice.partyId },
          ],
        });
      } else if (deltaAmount < 0 && data.status === 'UNPAID') {
        // If resetting to UNPAID, remove linked vouchers and journal entries
        const vouchers = await tx.voucher.findMany({ where: { invoiceId: data.invoiceId } });
        for (const v of vouchers) {
          await tx.journalEntry.deleteMany({
            where: { referenceType: 'VOUCHER', referenceId: v.id },
          });
        }
        await tx.voucher.deleteMany({ where: { invoiceId: data.invoiceId } });
      }

      // 3. Audit Log
      await tx.auditLog.create({
        data: {
          action: 'PAYMENT',
          entityType: 'INVOICE',
          entityId: data.invoiceId,
          summary: `Updated payment status of ${invoice.invoiceNo} to ${data.status} (Paid: ₹${targetPaid.toFixed(2)} of ₹${grandTotalNum.toFixed(2)})`,
        },
      });
    });

    revalidatePath('/invoices');
    revalidatePath('/vouchers');
    revalidatePath('/ledgers');
    revalidatePath('/');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update payment status.' };
  }
}

export async function createCreditDebitNoteAction(data: {
  invoiceId: string;
  noteType: 'CREDIT_NOTE' | 'DEBIT_NOTE';
  reason: string;
  taxableAmount: number;
  gstPct: number;
}) {
  try {
    const invoice = await prisma.invoice.findUniqueOrThrow({
      where: { id: data.invoiceId },
      include: { party: true },
    });

    const count = await prisma.creditDebitNote.count();
    const prefix = data.noteType === 'CREDIT_NOTE' ? 'CN-' : 'DN-';
    const noteNo = `${prefix}${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const taxable = new Prisma.Decimal(data.taxableAmount);
    const gstRate = new Prisma.Decimal(data.gstPct);
    const taxAmount = taxable.times(gstRate).dividedBy(100);

    let cgst = new Prisma.Decimal(0);
    let sgst = new Prisma.Decimal(0);
    let igst = new Prisma.Decimal(0);

    if (invoice.isInterState) {
      igst = taxAmount;
    } else {
      cgst = taxAmount.dividedBy(2);
      sgst = taxAmount.minus(cgst);
    }

    const totalAmount = taxable.plus(taxAmount);

    const note = await prisma.$transaction(async (tx) => {
      const createdNote = await tx.creditDebitNote.create({
        data: {
          noteNo,
          noteType: data.noteType,
          invoiceId: data.invoiceId,
          partyId: invoice.partyId,
          reason: data.reason,
          taxableAmount: taxable,
          gstPct: gstRate,
          cgst,
          sgst,
          igst,
          totalAmount,
        },
      });

      // Post Balanced Double-Entry Journal Entry
      await postCreditDebitNoteJournal(tx, createdNote.id);

      // Audit Log
      await tx.auditLog.create({
        data: {
          action: 'UPDATE',
          entityType: 'INVOICE',
          entityId: data.invoiceId,
          summary: `Created ${data.noteType} ${noteNo} for ₹${totalAmount.toFixed(2)} against ${invoice.invoiceNo}: ${data.reason}`,
        },
      });

      return createdNote;
    });

    revalidatePath('/invoices');
    revalidatePath('/ledgers');
    revalidatePath('/gst');
    return { success: true, note };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create credit/debit note.' };
  }
}

export async function deleteInvoiceAction(invoiceId: string) {
  try {
    const invoice = await prisma.invoice.findUniqueOrThrow({
      where: { id: invoiceId },
      include: { party: true, vouchers: true },
    });

    await prisma.$transaction(async (tx) => {
      // 1. Remove linked journal entries for this invoice
      const invoiceJournals = await tx.journalEntry.findMany({
        where: { referenceType: 'INVOICE', referenceId: invoiceId },
      });
      for (const j of invoiceJournals) {
        await tx.journalLine.deleteMany({ where: { journalEntryId: j.id } });
        await tx.journalEntry.delete({ where: { id: j.id } });
      }

      // 2. Remove linked credit/debit notes and their journals
      const notes = await tx.creditDebitNote.findMany({ where: { invoiceId } });
      for (const n of notes) {
        const noteJournals = await tx.journalEntry.findMany({
          where: { referenceType: 'CREDIT_NOTE', referenceId: n.id },
        });
        for (const nj of noteJournals) {
          await tx.journalLine.deleteMany({ where: { journalEntryId: nj.id } });
          await tx.journalEntry.delete({ where: { id: nj.id } });
        }
        await tx.creditDebitNote.delete({ where: { id: n.id } });
      }

      // 3. Unlink or remove linked vouchers
      for (const v of invoice.vouchers) {
        await tx.voucher.update({
          where: { id: v.id },
          data: { invoiceId: null },
        });
      }

      // 4. Delete invoice lines and invoice
      await tx.invoiceLine.deleteMany({ where: { invoiceId } });
      await tx.invoice.delete({ where: { id: invoiceId } });

      // 5. Audit Log
      await tx.auditLog.create({
        data: {
          action: 'DELETE',
          entityType: 'INVOICE',
          entityId: invoiceId,
          summary: `Deleted invoice ${invoice.invoiceNo} (₹${parseFloat(invoice.grandTotal.toString()).toFixed(2)}) and cleaned up linked journal entries.`,
        },
      });
    });

    revalidatePath('/invoices');
    revalidatePath('/ledgers');
    revalidatePath('/gst');
    revalidatePath('/');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete invoice.' };
  }
}


