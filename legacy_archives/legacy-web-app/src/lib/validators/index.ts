import { z } from 'zod';

export const equipmentSchema = z.object({
  sku: z.string().min(2, 'SKU is required (min 2 chars)'),
  name: z.string().min(3, 'Item name is required'),
  unit: z.enum(['Nos', 'Sets', 'Sq.Ft', 'Meters']),
  trackingMode: z.enum(['BULK', 'SERIALIZED']).default('BULK'),
  serialNumbersJson: z.string().optional().nullable(),
  openingQty: z.coerce.number().int().min(0).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).default(10),
  dailyRate: z.coerce.number().min(0).default(0),
  weeklyRate: z.coerce.number().min(0).default(0),
  monthlyRate: z.coerce.number().min(0).default(0),
  minRentalDays: z.coerce.number().int().min(1).default(1),
  replacementCost: z.coerce.number().min(0).default(0),
  defaultRepairFee: z.coerce.number().min(0).default(0),
  taxGroupId: z.string().min(1, 'Tax group is required'),
  customGstRate: z.coerce.number().min(0).max(28).optional().nullable(),
});

export const equipmentEditSchema = equipmentSchema.extend({
  id: z.string().min(1),
  stockAdjustmentDelta: z.coerce.number().int().optional(),
  stockAdjustmentReason: z.string().optional(),
});

export const kitSchema = z.object({
  name: z.string().min(3, 'Kit name is required'),
  description: z.string().optional(),
  lines: z.array(
    z.object({
      itemId: z.string().min(1),
      defaultQty: z.coerce.number().int().positive('Quantity must be greater than 0'),
    })
  ).min(1, 'At least one item is required in a kit'),
});

export const partySchema = z.object({
  name: z.string().min(2, 'Contractor name is required'),
  contactPerson: z.string().optional().nullable(),
  phone: z.string().min(10, 'Valid 10-digit phone number is required'),
  whatsapp: z.string().optional().nullable(),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format').optional().or(z.literal('')),
  stateCode: z.string().length(2, 'State code must be 2 digits').default('33'),
  address: z.string().min(5, 'Address is required'),
  creditLimit: z.coerce.number().min(0).default(0),
  cautionDepositBalance: z.coerce.number().min(0).default(0),
});

export const partySiteSchema = z.object({
  partyId: z.string().min(1),
  siteName: z.string().min(2, 'Site name is required'),
  address: z.string().min(5, 'Site address is required'),
  stateCode: z.string().length(2).default('33'),
  siteEngineerName: z.string().optional().nullable(),
  siteEngineerPhone: z.string().optional().nullable(),
});

export const challanLineSchema = z.object({
  itemId: z.string().min(1),
  qtyGood: z.coerce.number().int().min(0).default(0),
  qtyDamaged: z.coerce.number().int().min(0).default(0),
  qtyLost: z.coerce.number().int().min(0).default(0),
  appliedRepairFee: z.coerce.number().min(0).default(0),
  appliedShortageFee: z.coerce.number().min(0).default(0),
});

export const outwardChallanSchema = z.object({
  partyId: z.string().min(1, 'Please select a contractor'),
  toSiteId: z.string().min(1, 'Please select a delivery site'),
  challanDate: z.coerce.date(),
  vehicleNo: z.string().optional().nullable(),
  driverName: z.string().optional().nullable(),
  driverPhone: z.string().optional().nullable(),
  transportFee: z.coerce.number().min(0).default(0),
  hamaliFee: z.coerce.number().min(0).default(0),
  notes: z.string().optional().nullable(),
  lines: z.array(
    z.object({
      itemId: z.string().min(1),
      qtyGood: z.coerce.number().int().positive('Quantity must be at least 1'),
      rate: z.coerce.number().min(0).optional(),
    })
  ).min(1, 'At least one equipment item must be dispatched'),
});

export const inwardReturnChallanSchema = z.object({
  partyId: z.string().min(1, 'Please select a contractor'),
  fromSiteId: z.string().min(1, 'Please select the site of return'),
  challanDate: z.coerce.date(),
  vehicleNo: z.string().optional().nullable(),
  driverName: z.string().optional().nullable(),
  driverPhone: z.string().optional().nullable(),
  transportFee: z.coerce.number().min(0).default(0),
  notes: z.string().optional().nullable(),
  lines: z.array(challanLineSchema).min(1, 'At least one return item row is required'),
});

export const siteTransferChallanSchema = z.object({
  partyId: z.string().min(1),
  fromSiteId: z.string().min(1, 'Select source site'),
  toSiteId: z.string().min(1, 'Select destination site'),
  challanDate: z.coerce.date(),
  vehicleNo: z.string().optional().nullable(),
  driverName: z.string().optional().nullable(),
  transportFee: z.coerce.number().min(0).default(0),
  lines: z.array(
    z.object({
      itemId: z.string().min(1),
      qtyGood: z.coerce.number().int().positive(),
    })
  ).min(1, 'At least one item must be transferred'),
});

export const invoiceGenerateSchema = z.object({
  partyId: z.string().min(1),
  siteId: z.string().optional().nullable(),
  billingFrom: z.coerce.date(),
  billingTo: z.coerce.date(),
  docType: z.enum(['TAX_INVOICE', 'BILL_OF_SUPPLY', 'ESTIMATE']).default('TAX_INVOICE'),
  taxMode: z.enum(['EXCLUSIVE', 'INCLUSIVE', 'EXEMPT']).default('EXCLUSIVE'),
  wholeBillGstOverride: z.coerce.number().min(0).max(28).optional().nullable(),
  lines: z.array(
    z.object({
      section: z.enum(['RENTAL', 'TRANSPORT', 'HAMALI', 'DAMAGE', 'SHORTAGE', 'DEPOSIT_ADJUST']),
      itemId: z.string().optional().nullable(),
      description: z.string().min(1),
      hsnSacCode: z.string().default('997312'),
      qty: z.coerce.number().min(0),
      days: z.coerce.number().int().min(1).default(1),
      rate: z.coerce.number().min(0),
      taxableAmount: z.coerce.number().min(0),
      appliedGstPct: z.coerce.number().min(0).max(28),
      gstOverrideLevel: z.enum(['ROW', 'SECTION', 'BILL', 'DEFAULT']).optional(),
    })
  ).min(1, 'At least one bill line item is required'),
  notes: z.string().optional().nullable(),
});

export const voucherSchema = z.object({
  voucherType: z.enum(['RECEIPT', 'PAYMENT', 'CONTRA', 'EXPENSE']),
  paymentMode: z.enum(['CASH', 'UPI', 'NEFT_RTGS', 'CHEQUE', 'DEPOSIT_ADJUST']),
  partyId: z.string().optional().nullable(),
  invoiceId: z.string().optional().nullable(),
  amount: z.coerce.number().positive('Amount must be positive'),
  date: z.coerce.date(),
  pdcDate: z.coerce.date().optional().nullable(),
  chequeNo: z.string().optional().nullable(),
  chequeBank: z.string().optional().nullable(),
  referenceNo: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const companySettingsSchema = z.object({
  companyName: z.string().min(3),
  tagline: z.string().optional().nullable(),
  address: z.string().min(5),
  city: z.string().min(2),
  state: z.string().min(2),
  stateCode: z.string().length(2),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format'),
  pan: z.string().length(10),
  phone: z.string().min(10),
  email: z.string().email(),
  bankName: z.string().min(2),
  accountNo: z.string().min(5),
  ifsc: z.string().min(5),
  upiId: z.string().min(3),
  dcPrefix: z.string().default('DC-'),
  invoicePrefix: z.string().default('INV-'),
  graceHours: z.coerce.number().int().min(0).max(24).default(2),
  termsAndConditions: z.string().min(10),
  enableGst: z.boolean().default(true),
  enableIgst: z.boolean().default(true),
  enableTransportFee: z.boolean().default(true),
  enableHamaliFee: z.boolean().default(true),
  enableDamageFee: z.boolean().default(true),
  enableShortageFee: z.boolean().default(true),
  enableCautionDeposit: z.boolean().default(true),
  enableRoundOff: z.boolean().default(true),
  enableRepairModule: z.boolean().default(true),
  enableHsnCode: z.boolean().default(true),
  enableQrCodeOnPrint: z.boolean().default(true),
  enableGatePassOnInvoice: z.boolean().default(true),
});

