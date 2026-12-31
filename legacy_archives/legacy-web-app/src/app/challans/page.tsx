import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { ChallansClient } from './challans-client';

export const revalidate = 0;

export default async function ChallansPage() {
  const [challans, parties, equipment, kits, company, activeBatches, quotations] = await Promise.all([
    prisma.challan.findMany({
      include: {
        party: true,
        toSite: true,
        fromSite: true,
        lines: {
          include: { item: true },
        },
      },
      orderBy: { challanDate: 'desc' },
    }),
    prisma.party.findMany({
      where: { isArchived: false },
      include: { sites: true },
      orderBy: { name: 'asc' },
    }),
    prisma.equipmentItem.findMany({
      where: { isArchived: false },
      orderBy: { name: 'asc' },
    }),
    prisma.equipmentKit.findMany({
      include: {
        lines: { include: { item: true } },
      },
    }),
    getCompanySettings(),
    prisma.rentalBatch.findMany({
      where: { status: 'ACTIVE', openQty: { gt: 0 } },
      include: { item: true, site: true },
    }),
    prisma.quotation.findMany({
      include: { lines: { include: { item: true } }, party: true },
    }),
  ]);

  return (
    <ChallansClient
      challans={challans.map((c) => ({
        ...c,
        transportFee: parseFloat(c.transportFee.toString()),
        hamaliFee: parseFloat(c.hamaliFee.toString()),
        lines: c.lines.map((l) => ({
          ...l,
          appliedRepairFee: parseFloat(l.appliedRepairFee.toString()),
          appliedShortageFee: parseFloat(l.appliedShortageFee.toString()),
        })),
      }))}
      parties={parties}
      equipment={equipment.map((e) => ({
        ...e,
        dailyRate: parseFloat(e.dailyRate.toString()),
      }))}
      kits={kits}
      company={company}
      activeBatches={activeBatches.map((b) => ({
        ...b,
        qtyRemaining: b.openQty,
        ratePerDay: parseFloat(b.agreedDailyRate.toString()),
      }))}
      quotations={quotations.map((q) => ({
        ...q,
        lines: q.lines.map((ql) => ({
          ...ql,
          agreedDailyRate: parseFloat(ql.agreedDailyRate.toString()),
          agreedMonthlyRate: parseFloat(ql.agreedMonthlyRate.toString()),
        })),
      }))}
    />
  );
}


