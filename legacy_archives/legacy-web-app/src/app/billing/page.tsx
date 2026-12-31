import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { BillingClient } from './billing-client';

export const revalidate = 0;

export default async function BillingPage() {
  const [parties, equipment, company, rentalBatches] = await Promise.all([
    prisma.party.findMany({
      where: { isArchived: false },
      include: { sites: true },
      orderBy: { name: 'asc' },
    }),
    prisma.equipmentItem.findMany({
      where: { isArchived: false },
      orderBy: { name: 'asc' },
    }),
    getCompanySettings(),
    prisma.rentalBatch.findMany({
      where: { status: 'ACTIVE', openQty: { gt: 0 } },
      include: { item: true, site: true },
      orderBy: { startDate: 'asc' },
    }),
  ]);

  return (
    <BillingClient
      parties={parties.map((p) => ({
        ...p,
        creditLimit: parseFloat(p.creditLimit.toString()),
        cautionDepositBalance: parseFloat(p.cautionDepositBalance.toString()),
      }))}
      equipment={equipment.map((e) => ({
        ...e,
        dailyRate: parseFloat(e.dailyRate.toString()),
        monthlyRate: parseFloat(e.monthlyRate.toString()),
      }))}
      company={company}
      rentalBatches={rentalBatches.map((b) => ({
        ...b,
        qtyRemaining: b.openQty,
        ratePerDay: parseFloat(b.agreedDailyRate.toString()),
        item: {
          ...b.item,
          dailyRate: parseFloat(b.item.dailyRate.toString()),
          monthlyRate: parseFloat(b.item.monthlyRate.toString()),
        },
      }))}
    />
  );
}


