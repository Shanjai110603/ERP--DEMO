import { prisma } from '@/lib/db';

export interface CompanySettingsRecord {
  id: string;
  companyName: string;
  tagline: string | null;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  gstin: string;
  pan: string;
  phone: string;
  email: string;
  bankName: string;
  accountNo: string;
  ifsc: string;
  upiId: string;
  dcPrefix: string;
  invoicePrefix: string;
  graceHours: number;
  termsAndConditions: string;
  enableGst: boolean;
  enableIgst: boolean;
  enableTransportFee: boolean;
  enableHamaliFee: boolean;
  enableDamageFee: boolean;
  enableShortageFee: boolean;
  enableCautionDeposit: boolean;
  enableRoundOff: boolean;
  enableRepairModule: boolean;
  enableHsnCode: boolean;
  enableQrCodeOnPrint: boolean;
  enableGatePassOnInvoice: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DEFAULT_COMPANY_RECORD = {
  companyName: 'ERP Demo Model',
  tagline: 'Centering, Scaffolding & Construction Machinery Rentals ERP',
  address: 'SF No. 142/2A, Industrial Estate Road',
  city: 'Coimbatore',
  state: 'Tamil Nadu',
  stateCode: '33',
  gstin: '33AABCS1429B1Z5',
  pan: 'AABCS1429B',
  phone: '+91 98422 12345',
  email: 'demo@erpdemo.in',
  bankName: 'State Bank of India',
  accountNo: '30129482910',
  ifsc: 'SBIN0000898',
  upiId: 'erpdemo@sbi',
  dcPrefix: 'DC-',
  invoicePrefix: 'INV-',
  graceHours: 2,
  termsAndConditions:
    '1. Equipment must be inspected before dispatch.\n2. Damage/loss during hire will be charged at current replacement rates.\n3. Minimum hire period applies as per agreement.\n4. Hire charges continue until physical return at our yard.\n5. Jurisdiction: Coimbatore courts only.',
  enableGst: true,
  enableIgst: true,
  enableTransportFee: true,
  enableHamaliFee: true,
  enableDamageFee: true,
  enableShortageFee: true,
  enableCautionDeposit: true,
  enableRoundOff: true,
  enableRepairModule: true,
  enableHsnCode: true,
  enableQrCodeOnPrint: true,
  enableGatePassOnInvoice: true,
};

/**
 * Retrieves the master Company Settings from the local SQLite database.
 * If the database table is empty, auto-seeds the default master record into SQLite
 * and returns it, guaranteeing zero undefined/null fields and eliminating inline fallbacks.
 */
export async function getCompanySettings(): Promise<CompanySettingsRecord> {
  let company = await prisma.companySettings.findFirst();

  if (!company) {
    company = await prisma.companySettings.create({
      data: DEFAULT_COMPANY_RECORD,
    });
  }

  return company;
}
