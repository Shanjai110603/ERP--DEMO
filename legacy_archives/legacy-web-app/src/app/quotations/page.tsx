import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { QuotationsClient } from './quotations-client';

export const revalidate = 0;

export default async function QuotationsPage() {
  const [quotations, parties, equipment, company] = await Promise.all([
    prisma.quotation.findMany({
      include: {
        party: true,
        lines: { include: { item: true } },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.party.findMany({ where: { isArchived: false } }),
    prisma.equipmentItem.findMany({ where: { isArchived: false } }),
    getCompanySettings(),
  ]);

  return (
    <QuotationsClient
      quotations={quotations.map((q) => ({
        ...q,
        transportFee: parseFloat(q.transportFee.toString()),
        cautionDeposit: parseFloat(q.cautionDeposit.toString()),
        lines: q.lines.map((l) => ({
          ...l,
          agreedDailyRate: parseFloat(l.agreedDailyRate.toString()),
          agreedMonthlyRate: parseFloat(l.agreedMonthlyRate.toString()),
        })),
      }))}
      parties={parties}
      equipment={equipment}
      company={company}
    />
  );
}


