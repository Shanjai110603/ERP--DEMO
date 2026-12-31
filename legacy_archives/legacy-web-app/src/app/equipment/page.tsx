import { prisma } from '@/lib/db';
import { EquipmentClient } from './equipment-client';

export const revalidate = 0;

export default async function EquipmentPage() {
  const [items, taxGroups, kits] = await Promise.all([
    prisma.equipmentItem.findMany({
      where: { isArchived: false },
      orderBy: { name: 'asc' },
    }),
    prisma.taxGroup.findMany(),
    prisma.equipmentKit.findMany({
      include: {
        lines: {
          include: { item: true },
        },
      },
    }),
  ]);

  return (
    <EquipmentClient
      initialItems={items.map((i) => ({
        ...i,
        dailyRate: parseFloat(i.dailyRate.toString()),
        weeklyRate: parseFloat(i.weeklyRate.toString()),
        monthlyRate: parseFloat(i.monthlyRate.toString()),
        replacementCost: parseFloat(i.replacementCost.toString()),
        defaultRepairFee: parseFloat(i.defaultRepairFee.toString()),
      }))}
      taxGroups={taxGroups.map((tg) => ({
        ...tg,
        defaultGstRate: parseFloat(tg.defaultGstRate.toString()),
      }))}
      kits={kits}
    />
  );
}

