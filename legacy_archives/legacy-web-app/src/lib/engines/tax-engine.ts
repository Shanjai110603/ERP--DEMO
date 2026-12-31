import Decimal from 'decimal.js';

export type GstOverrideLevel = 'ROW' | 'SECTION' | 'BILL' | 'DEFAULT';

export interface ResolveGstRateParams {
  rowOverride?: number | null;
  sectionOverride?: number | null;
  wholeBillOverride?: number | null;
  itemCustomGstRate?: number | null;
  taxGroupDefaultGstRate?: number | null;
}

export interface ResolveGstRateResult {
  rate: Decimal;
  level: GstOverrideLevel;
}

/**
 * 4-Level Hierarchical GST Resolution Engine
 * Priority: Row (L1) -> Section (L2) -> Whole-Bill (L3) -> Item/TaxGroup Default (L4)
 */
export function resolveGstRate(params: ResolveGstRateParams): ResolveGstRateResult {
  // Level 1: Row Override
  if (params.rowOverride !== undefined && params.rowOverride !== null && !isNaN(params.rowOverride)) {
    return { rate: new Decimal(params.rowOverride), level: 'ROW' };
  }

  // Level 2: Section Override
  if (params.sectionOverride !== undefined && params.sectionOverride !== null && !isNaN(params.sectionOverride)) {
    return { rate: new Decimal(params.sectionOverride), level: 'SECTION' };
  }

  // Level 3: Whole-Bill Override
  if (params.wholeBillOverride !== undefined && params.wholeBillOverride !== null && !isNaN(params.wholeBillOverride)) {
    return { rate: new Decimal(params.wholeBillOverride), level: 'BILL' };
  }

  // Level 4: Item Custom Rate or Tax Group Default
  if (params.itemCustomGstRate !== undefined && params.itemCustomGstRate !== null && !isNaN(params.itemCustomGstRate)) {
    return { rate: new Decimal(params.itemCustomGstRate), level: 'DEFAULT' };
  }

  if (params.taxGroupDefaultGstRate !== undefined && params.taxGroupDefaultGstRate !== null && !isNaN(params.taxGroupDefaultGstRate)) {
    return { rate: new Decimal(params.taxGroupDefaultGstRate), level: 'DEFAULT' };
  }

  // Fallback default for scaffolding rental if unspecified
  return { rate: new Decimal(18.0), level: 'DEFAULT' };
}

export interface LineTaxCalculationInput {
  grossOrTaxableAmount: Decimal | number;
  gstRate: Decimal | number;
  taxMode: 'EXCLUSIVE' | 'INCLUSIVE' | 'EXEMPT';
  isInterState: boolean;
}

export interface LineTaxCalculationResult {
  taxableAmount: Decimal;
  gstPct: Decimal;
  cgstAmount: Decimal;
  sgstAmount: Decimal;
  igstAmount: Decimal;
  taxAmount: Decimal;
  lineTotal: Decimal;
}

/**
 * Line Tax Calculator with Indian GST Math (Intra vs Inter-State & Inclusive vs Exclusive)
 */
export function calculateLineTax(input: LineTaxCalculationInput): LineTaxCalculationResult {
  const base = new Decimal(input.grossOrTaxableAmount);
  const gstPct = input.taxMode === 'EXEMPT' ? new Decimal(0) : new Decimal(input.gstRate);

  let taxableAmount = new Decimal(0);
  let taxAmount = new Decimal(0);
  let lineTotal = new Decimal(0);

  if (input.taxMode === 'EXEMPT') {
    taxableAmount = base;
    taxAmount = new Decimal(0);
    lineTotal = base;
  } else if (input.taxMode === 'INCLUSIVE') {
    // grossAmount = taxableAmount * (1 + gstPct / 100)
    // taxableAmount = grossAmount / (1 + gstPct / 100)
    const factor = new Decimal(1).plus(gstPct.dividedBy(100));
    taxableAmount = base.dividedBy(factor).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    taxAmount = base.minus(taxableAmount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    lineTotal = base;
  } else {
    // EXCLUSIVE
    taxableAmount = base.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    taxAmount = taxableAmount.times(gstPct).dividedBy(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    lineTotal = taxableAmount.plus(taxAmount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }

  let cgstAmount = new Decimal(0);
  let sgstAmount = new Decimal(0);
  let igstAmount = new Decimal(0);

  if (input.isInterState) {
    igstAmount = taxAmount;
  } else {
    cgstAmount = taxAmount.dividedBy(2).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    sgstAmount = taxAmount.minus(cgstAmount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }

  return {
    taxableAmount,
    gstPct,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxAmount,
    lineTotal,
  };
}

export interface InvoiceTotalsSummary {
  subtotal: Decimal;
  totalCgst: Decimal;
  totalSgst: Decimal;
  totalIgst: Decimal;
  totalTax: Decimal;
  unroundedTotal: Decimal;
  roundOff: Decimal;
  grandTotal: Decimal;
}

/**
 * Aggregates all invoice lines and applies mathematical rounding off to the nearest ₹1
 */
export function calculateInvoiceTotals(lines: LineTaxCalculationResult[]): InvoiceTotalsSummary {
  let subtotal = new Decimal(0);
  let totalCgst = new Decimal(0);
  let totalSgst = new Decimal(0);
  let totalIgst = new Decimal(0);

  for (const line of lines) {
    subtotal = subtotal.plus(line.taxableAmount);
    totalCgst = totalCgst.plus(line.cgstAmount);
    totalSgst = totalSgst.plus(line.sgstAmount);
    totalIgst = totalIgst.plus(line.igstAmount);
  }

  const totalTax = totalCgst.plus(totalSgst).plus(totalIgst);
  const unroundedTotal = subtotal.plus(totalTax);
  const roundedGrandTotal = unroundedTotal.round();
  const roundOff = roundedGrandTotal.minus(unroundedTotal).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  return {
    subtotal: subtotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP),
    totalCgst: totalCgst.toDecimalPlaces(2, Decimal.ROUND_HALF_UP),
    totalSgst: totalSgst.toDecimalPlaces(2, Decimal.ROUND_HALF_UP),
    totalIgst: totalIgst.toDecimalPlaces(2, Decimal.ROUND_HALF_UP),
    totalTax: totalTax.toDecimalPlaces(2, Decimal.ROUND_HALF_UP),
    unroundedTotal: unroundedTotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP),
    roundOff,
    grandTotal: roundedGrandTotal,
  };
}

