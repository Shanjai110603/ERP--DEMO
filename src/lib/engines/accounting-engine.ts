import { PrismaClient, Prisma } from '@prisma/client';
import Decimal from 'decimal.js';

export interface JournalLineInput {
  accountId: string;
  debit: Decimal | number;
  credit: Decimal | number;
  partyId?: string | null;
}

export interface CreateJournalEntryParams {
  entryNumber?: string;
  date: Date;
  narration: string;
  referenceType?: string | null;
  referenceId?: string | null;
  lines: JournalLineInput[];
}

/**
 * Creates an immutable balanced Double-Entry Journal Entry
 * STRICT RULE: Throws immediately if SUM(debits) !== SUM(credits)
 */
export async function createJournalEntry(
  tx: Prisma.TransactionClient,
  params: CreateJournalEntryParams
) {
  let totalDebit = new Decimal(0);
  let totalCredit = new Decimal(0);

  for (const line of params.lines) {
    totalDebit = totalDebit.plus(new Decimal(line.debit));
    totalCredit = totalCredit.plus(new Decimal(line.credit));
  }

  // Ensure balance up to 2 decimal places
  const diff = totalDebit.minus(totalCredit).abs();
  if (diff.greaterThan(0.01)) {
    throw new Error(
      `Double-Entry Unbalanced Error: Total Debits (₹${totalDebit.toFixed(2)}) must equal Total Credits (₹${totalCredit.toFixed(2)}). Variance: ₹${diff.toFixed(2)}`
    );
  }

  const count = await tx.journalEntry.count();
  const entryNumber = params.entryNumber || `JV-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

  const entry = await tx.journalEntry.create({
    data: {
      entryNumber,
      date: params.date,
      narration: params.narration,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      totalDebit: new Prisma.Decimal(totalDebit.toFixed(2)),
      totalCredit: new Prisma.Decimal(totalCredit.toFixed(2)),
      lines: {
        create: params.lines.map((line) => ({
          accountId: line.accountId,
          debit: new Prisma.Decimal(new Decimal(line.debit).toFixed(2)),
          credit: new Prisma.Decimal(new Decimal(line.credit).toFixed(2)),
          partyId: line.partyId || null,
        })),
      },
    },
    include: { lines: true },
  });

  return entry;
}

/**
 * Automatically posts Journal Entry when an Invoice is finalized
 */
export async function postInvoiceJournal(
  tx: Prisma.TransactionClient,
  invoiceId: string
) {
  const invoice = await tx.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: { lines: true, party: true },
  });

  // Find standard accounts by code
  const accounts = await tx.account.findMany();
  const getAcctId = (code: string) => {
    const found = accounts.find((a) => a.code === code);
    if (!found) throw new Error(`Standard chart of account with code ${code} not found.`);
    return found.id;
  };

  const arAcctId = getAcctId('1030'); // Accounts Receivable
  const rentalIncomeAcctId = getAcctId('4010'); // Rental Income
  const transportIncomeAcctId = getAcctId('4020'); // Transport Income
  const damageIncomeAcctId = getAcctId('4030'); // Damage Recovery
  const outputCgstAcctId = getAcctId('2031'); // Output CGST
  const outputSgstAcctId = getAcctId('2032'); // Output SGST
  const outputIgstAcctId = getAcctId('2033'); // Output IGST

  const lines: JournalLineInput[] = [];

  // Dr. Accounts Receivable (Gross Total)
  lines.push({
    accountId: arAcctId,
    debit: invoice.grandTotal,
    credit: 0,
    partyId: invoice.partyId,
  });

  // Cr. Income categorized by section
  let rentalSubtotal = new Decimal(0);
  let transportSubtotal = new Decimal(0);
  let damageSubtotal = new Decimal(0);

  for (const line of invoice.lines) {
    const taxable = new Decimal(line.taxableAmount.toString());
    if (line.section === 'TRANSPORT' || line.section === 'HAMALI') {
      transportSubtotal = transportSubtotal.plus(taxable);
    } else if (line.section === 'DAMAGE' || line.section === 'SHORTAGE') {
      damageSubtotal = damageSubtotal.plus(taxable);
    } else {
      rentalSubtotal = rentalSubtotal.plus(taxable);
    }
  }

  if (rentalSubtotal.greaterThan(0)) {
    lines.push({
      accountId: rentalIncomeAcctId,
      debit: 0,
      credit: rentalSubtotal,
    });
  }

  if (transportSubtotal.greaterThan(0)) {
    lines.push({
      accountId: transportIncomeAcctId,
      debit: 0,
      credit: transportSubtotal,
    });
  }

  if (damageSubtotal.greaterThan(0)) {
    lines.push({
      accountId: damageIncomeAcctId,
      debit: 0,
      credit: damageSubtotal,
    });
  }

  // Cr. Taxes
  if (invoice.isInterState) {
    if (new Decimal(invoice.totalIgst.toString()).greaterThan(0)) {
      lines.push({
        accountId: outputIgstAcctId,
        debit: 0,
        credit: invoice.totalIgst,
      });
    }
  } else {
    if (new Decimal(invoice.totalCgst.toString()).greaterThan(0)) {
      lines.push({
        accountId: outputCgstAcctId,
        debit: 0,
        credit: invoice.totalCgst,
      });
    }
    if (new Decimal(invoice.totalSgst.toString()).greaterThan(0)) {
      lines.push({
        accountId: outputSgstAcctId,
        debit: 0,
        credit: invoice.totalSgst,
      });
    }
  }

  // Round-off adjustment if any
  const roundOff = new Decimal(invoice.roundOff.toString());
  if (!roundOff.isZero()) {
    if (roundOff.isPositive()) {
      lines.push({
        accountId: rentalIncomeAcctId,
        debit: 0,
        credit: roundOff,
      });
    } else {
      lines.push({
        accountId: rentalIncomeAcctId,
        debit: roundOff.abs(),
        credit: 0,
      });
    }
  }

  return createJournalEntry(tx, {
    entryNumber: `JV-${invoice.invoiceNo}`,
    date: invoice.createdAt,
    narration: `Tax Invoice ${invoice.invoiceNo} billed to ${invoice.party.name}`,
    referenceType: 'INVOICE',
    referenceId: invoice.id,
    lines,
  });
}

/**
 * Automatically posts Journal Entry for Credit/Debit Note
 */
export async function postCreditDebitNoteJournal(
  tx: Prisma.TransactionClient,
  noteId: string
) {
  const note = await tx.creditDebitNote.findUniqueOrThrow({
    where: { id: noteId },
    include: { invoice: true, party: true },
  });

  const accounts = await tx.account.findMany();
  const getAcctId = (code: string) => accounts.find((a) => a.code === code)!.id;

  const arAcctId = getAcctId('1030');
  const rentalIncomeAcctId = getAcctId('4010');
  const outputCgstAcctId = getAcctId('2031');
  const outputSgstAcctId = getAcctId('2032');
  const outputIgstAcctId = getAcctId('2033');

  const lines: JournalLineInput[] = [];

  if (note.noteType === 'CREDIT_NOTE') {
    // Credit Note: Dr. Income + Dr. GST / Cr. Accounts Receivable
    lines.push({
      accountId: rentalIncomeAcctId,
      debit: note.taxableAmount,
      credit: 0,
    });

    if (note.invoice.isInterState) {
      lines.push({
        accountId: outputIgstAcctId,
        debit: note.igst,
        credit: 0,
      });
    } else {
      lines.push({
        accountId: outputCgstAcctId,
        debit: note.cgst,
        credit: 0,
      });
      lines.push({
        accountId: outputSgstAcctId,
        debit: note.sgst,
        credit: 0,
      });
    }

    lines.push({
      accountId: arAcctId,
      debit: 0,
      credit: note.totalAmount,
      partyId: note.partyId,
    });
  } else {
    // Debit Note: Dr. Accounts Receivable / Cr. Income + Cr. GST
    lines.push({
      accountId: arAcctId,
      debit: note.totalAmount,
      credit: 0,
      partyId: note.partyId,
    });

    lines.push({
      accountId: rentalIncomeAcctId,
      debit: 0,
      credit: note.taxableAmount,
    });

    if (note.invoice.isInterState) {
      lines.push({
        accountId: outputIgstAcctId,
        debit: 0,
        credit: note.igst,
      });
    } else {
      lines.push({
        accountId: outputCgstAcctId,
        debit: 0,
        credit: note.cgst,
      });
      lines.push({
        accountId: outputSgstAcctId,
        debit: 0,
        credit: note.sgst,
      });
    }
  }

  return createJournalEntry(tx, {
    entryNumber: `JV-${note.noteNo}`,
    date: note.createdAt,
    narration: `${note.noteType.replace('_', ' ')} ${note.noteNo} against ${note.invoice.invoiceNo}: ${note.reason}`,
    referenceType: 'CREDIT_NOTE',
    referenceId: note.id,
    lines,
  });
}

/**
 * Automatically posts Journal Entry for all voucher types (RECEIPT, PAYMENT, EXPENSE, CONTRA)
 */
export async function postGenericVoucher(
  tx: Prisma.TransactionClient,
  voucherId: string,
  options?: { expenseAccountId?: string; destinationAccountId?: string }
) {
  const voucher = await tx.voucher.findUniqueOrThrow({
    where: { id: voucherId },
    include: { party: true, invoice: true },
  });

  const accounts = await tx.account.findMany();
  const getAcctId = (code: string) => {
    const found = accounts.find((a) => a.code === code);
    if (!found) throw new Error(`Standard chart of account with code ${code} not found.`);
    return found.id;
  };

  const cashAcctId = getAcctId('1010');
  const bankAcctId = getAcctId('1020');
  const arAcctId = getAcctId('1030');
  const apAcctId = getAcctId('2010');
  const depositAcctId = getAcctId('2020');

  let modeAcctId = bankAcctId;
  if (voucher.paymentMode === 'CASH') {
    modeAcctId = cashAcctId;
  } else if (voucher.paymentMode === 'DEPOSIT_ADJUST') {
    modeAcctId = depositAcctId;
  }

  const lines: JournalLineInput[] = [];

  if (voucher.voucherType === 'RECEIPT') {
    // Dr. Cash/Bank/Deposit, Cr. Accounts Receivable
    lines.push(
      { accountId: modeAcctId, debit: voucher.amount, credit: 0 },
      { accountId: arAcctId, debit: 0, credit: voucher.amount, partyId: voucher.partyId }
    );

    // If invoice linked, update paidAmount & status
    if (voucher.invoiceId) {
      const inv = await tx.invoice.findUniqueOrThrow({ where: { id: voucher.invoiceId } });
      const newPaid = new Decimal(inv.paidAmount.toString()).plus(new Decimal(voucher.amount.toString()));
      const grand = new Decimal(inv.grandTotal.toString());
      const status = newPaid.greaterThanOrEqualTo(grand) ? 'PAID' : 'PARTIAL';
      await tx.invoice.update({
        where: { id: voucher.invoiceId },
        data: { paidAmount: new Prisma.Decimal(newPaid.toFixed(2)), status },
      });
    }
  } else if (voucher.voucherType === 'PAYMENT') {
    // Dr. Accounts Payable, Cr. Cash/Bank
    lines.push(
      { accountId: apAcctId, debit: voucher.amount, credit: 0, partyId: voucher.partyId },
      { accountId: modeAcctId, debit: 0, credit: voucher.amount }
    );
  } else if (voucher.voucherType === 'EXPENSE') {
    // Dr. Specific Expense Account, Cr. Cash/Bank
    const expenseId = options?.expenseAccountId || getAcctId('5010');
    lines.push(
      { accountId: expenseId, debit: voucher.amount, credit: 0 },
      { accountId: modeAcctId, debit: 0, credit: voucher.amount }
    );
  } else if (voucher.voucherType === 'CONTRA') {
    // Transfer between Cash & Bank
    const destId = options?.destinationAccountId || (modeAcctId === cashAcctId ? bankAcctId : cashAcctId);
    lines.push(
      { accountId: destId, debit: voucher.amount, credit: 0 },
      { accountId: modeAcctId, debit: 0, credit: voucher.amount }
    );
  }

  return createJournalEntry(tx, {
    entryNumber: `JV-${voucher.voucherNo}`,
    date: voucher.date,
    narration: `${voucher.voucherType} Voucher ${voucher.voucherNo} (${voucher.paymentMode}) - ${voucher.notes || voucher.referenceNo || 'Settled'}`,
    referenceType: 'VOUCHER',
    referenceId: voucher.id,
    lines,
  });
}

/**
 * Automatically posts Payment Receipt
 */
export async function postPaymentReceipt(
  tx: Prisma.TransactionClient,
  voucherId: string
) {
  const voucher = await tx.voucher.findUniqueOrThrow({
    where: { id: voucherId },
    include: { party: true, invoice: true },
  });

  const accounts = await tx.account.findMany();
  const getAcctId = (code: string) => accounts.find((a) => a.code === code)!.id;

  const cashAcctId = getAcctId('1010');
  const bankAcctId = getAcctId('1020');
  const arAcctId = getAcctId('1030');
  const depositAcctId = getAcctId('2020');

  let debitAcctId = bankAcctId;
  if (voucher.paymentMode === 'CASH') {
    debitAcctId = cashAcctId;
  } else if (voucher.paymentMode === 'DEPOSIT_ADJUST') {
    debitAcctId = depositAcctId;
  }

  const lines: JournalLineInput[] = [
    {
      accountId: debitAcctId,
      debit: voucher.amount,
      credit: 0,
    },
    {
      accountId: arAcctId,
      debit: 0,
      credit: voucher.amount,
      partyId: voucher.partyId,
    },
  ];

  // Update Invoice paidAmount and status if linked
  if (voucher.invoiceId) {
    const inv = await tx.invoice.findUniqueOrThrow({ where: { id: voucher.invoiceId } });
    const newPaid = new Decimal(inv.paidAmount.toString()).plus(new Decimal(voucher.amount.toString()));
    const grand = new Decimal(inv.grandTotal.toString());

    let status = 'PARTIAL';
    if (newPaid.greaterThanOrEqualTo(grand)) {
      status = 'PAID';
    }

    await tx.invoice.update({
      where: { id: voucher.invoiceId },
      data: {
        paidAmount: new Prisma.Decimal(newPaid.toFixed(2)),
        status,
      },
    });
  }

  return createJournalEntry(tx, {
    entryNumber: `JV-${voucher.voucherNo}`,
    date: voucher.date,
    narration: `Payment received (${voucher.paymentMode}) from ${voucher.party?.name || 'Party'} - Ref: ${voucher.referenceNo || voucher.chequeNo || 'N/A'}`,
    referenceType: 'VOUCHER',
    referenceId: voucher.id,
    lines,
  });
}

/**
 * Cheque Bounce Reversal
 */
export async function postChequeBounce(
  tx: Prisma.TransactionClient,
  voucherId: string
) {
  const voucher = await tx.voucher.findUniqueOrThrow({
    where: { id: voucherId },
    include: { party: true },
  });

  const accounts = await tx.account.findMany();
  const bankAcctId = accounts.find((a) => a.code === '1020')!.id;
  const arAcctId = accounts.find((a) => a.code === '1030')!.id;

  // Mark voucher as bounced
  await tx.voucher.update({
    where: { id: voucherId },
    data: { chequeStatus: 'BOUNCED' },
  });

  // Reverse: Dr. AR, Cr. Bank
  const lines: JournalLineInput[] = [
    {
      accountId: arAcctId,
      debit: voucher.amount,
      credit: 0,
      partyId: voucher.partyId,
    },
    {
      accountId: bankAcctId,
      debit: 0,
      credit: voucher.amount,
    },
  ];

  // Re-adjust invoice if linked
  if (voucher.invoiceId) {
    const inv = await tx.invoice.findUniqueOrThrow({ where: { id: voucher.invoiceId } });
    const newPaid = Math.max(0, parseFloat(inv.paidAmount.toString()) - parseFloat(voucher.amount.toString()));
    await tx.invoice.update({
      where: { id: voucher.invoiceId },
      data: {
        paidAmount: new Prisma.Decimal(newPaid),
        status: newPaid === 0 ? 'UNPAID' : 'PARTIAL',
      },
    });
  }

  return createJournalEntry(tx, {
    entryNumber: `JV-BOUNCE-${voucher.voucherNo}`,
    date: new Date(),
    narration: `CHEQUE BOUNCE REVERSAL: Cheque #${voucher.chequeNo || ''} from ${voucher.party?.name || 'Party'} bounced.`,
    referenceType: 'VOUCHER',
    referenceId: voucher.id,
    lines,
  });
}

/**
 * Automatically posts Journal Entry for Vendor Purchases (Capitalize Equipment & Accrue ITC)
 */
export async function postVendorPurchaseJournal(
  tx: Prisma.TransactionClient,
  purchaseId: string
) {
  const purchase = await tx.vendorPurchase.findUniqueOrThrow({
    where: { id: purchaseId },
  });

  const accounts = await tx.account.findMany();
  const getAcctId = (code: string) => {
    const found = accounts.find((a) => a.code === code);
    if (!found) throw new Error(`Standard chart of account with code ${code} not found.`);
    return found.id;
  };

  const assetAcctId = getAcctId('1050'); // Equipment & Scaffolding Fixed Assets
  const apAcctId = getAcctId('2010'); // Accounts Payable (Trade Creditors)
  const inputCgstAcctId = getAcctId('1061'); // Input CGST
  const inputSgstAcctId = getAcctId('1062'); // Input SGST
  const inputIgstAcctId = getAcctId('1063'); // Input IGST

  const total = new Decimal(purchase.totalAmount.toString());
  const gst = new Decimal(purchase.gstAmount.toString());
  const taxable = total.minus(gst);

  const lines: JournalLineInput[] = [];

  // Dr. Equipment Fixed Assets (Taxable Base)
  if (taxable.greaterThan(0)) {
    lines.push({
      accountId: assetAcctId,
      debit: taxable,
      credit: 0,
    });
  }

  // Dr. Input GST Credits
  if (gst.greaterThan(0)) {
    const isInterState = purchase.vendorGstin && !purchase.vendorGstin.startsWith('33');
    if (isInterState) {
      lines.push({
        accountId: inputIgstAcctId,
        debit: gst,
        credit: 0,
      });
    } else {
      const halfTax = gst.dividedBy(2);
      lines.push({
        accountId: inputCgstAcctId,
        debit: halfTax,
        credit: 0,
      });
      lines.push({
        accountId: inputSgstAcctId,
        debit: halfTax,
        credit: 0,
      });
    }
  }

  // Cr. Accounts Payable (Trade Creditors)
  lines.push({
    accountId: apAcctId,
    debit: 0,
    credit: total,
  });

  return createJournalEntry(tx, {
    entryNumber: `JV-PUR-${purchase.billNo ? purchase.billNo.replace(/[^a-zA-Z0-9-]/g, '') : purchase.id.slice(-6)}`,
    date: purchase.purchaseDate,
    narration: `Vendor purchase from ${purchase.vendorName} (Bill: ${purchase.billNo || 'N/A'}) - Total: ₹${total.toFixed(2)}`,
    referenceType: 'PURCHASE',
    referenceId: purchase.id,
    lines,
  });
}

/**
 * Automatically posts Journal Entry for Workshop Repair & Maintenance Costs
 */
export async function postRepairCostJournal(
  tx: Prisma.TransactionClient,
  repairLogId: string,
  cost: number,
  paymentMode: 'CASH' | 'BANK' | 'PAYABLE' = 'CASH'
) {
  if (!cost || cost <= 0) return null;

  const log = await tx.repairLog.findUniqueOrThrow({
    where: { id: repairLogId },
    include: { item: true },
  });

  const accounts = await tx.account.findMany();
  const getAcctId = (code: string) => {
    const found = accounts.find((a) => a.code === code);
    if (!found) throw new Error(`Standard chart of account with code ${code} not found.`);
    return found.id;
  };

  const repairExpenseAcctId = getAcctId('5010'); // Yard Maintenance & Welding Expense
  const cashAcctId = getAcctId('1010'); // Cash
  const bankAcctId = getAcctId('1020'); // Bank
  const apAcctId = getAcctId('2010'); // Accounts Payable

  let creditAcctId = cashAcctId;
  if (paymentMode === 'BANK') creditAcctId = bankAcctId;
  if (paymentMode === 'PAYABLE') creditAcctId = apAcctId;

  const costDecimal = new Decimal(cost);

  const lines: JournalLineInput[] = [
    {
      accountId: repairExpenseAcctId,
      debit: costDecimal,
      credit: 0,
    },
    {
      accountId: creditAcctId,
      debit: 0,
      credit: costDecimal,
    },
  ];

  return createJournalEntry(tx, {
    entryNumber: `JV-REP-${log.id.slice(-6)}`,
    date: new Date(),
    narration: `Workshop repair expense for ${log.item.name} (${log.repairedQty || log.damagedQty} units) - Tech: ${log.vendorOrTechnician || 'Yard Workshop'}`,
    referenceType: 'REPAIR',
    referenceId: log.id,
    lines,
  });
}
