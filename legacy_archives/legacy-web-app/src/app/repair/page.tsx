import { prisma } from '@/lib/db';
import { RepairClient } from './repair-client';

export const revalidate = 0;

export default async function RepairPage() {
  const [logs, itemsUnderRepair, allEquipment] = await Promise.all([
    prisma.repairLog.findMany({
      include: { item: true },
      orderBy: { receivedDate: 'desc' },
    }),
    prisma.equipmentItem.findMany({
      where: { underRepair: { gt: 0 } },
    }),
    prisma.equipmentItem.findMany({
      where: { isArchived: false },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <RepairClient
      repairLogs={logs.map((l) => ({
        ...l,
        repairCost: parseFloat(l.repairCost.toString()),
      }))}
      itemsUnderRepair={itemsUnderRepair.map((i) => ({
        ...i,
        defaultRepairFee: parseFloat(i.defaultRepairFee.toString()),
      }))}
      allEquipment={allEquipment.map((e) => ({
        ...e,
        dailyRate: parseFloat(e.dailyRate.toString()),
        monthlyRate: parseFloat(e.monthlyRate.toString()),
        replacementCost: parseFloat(e.replacementCost.toString()),
        defaultRepairFee: parseFloat(e.defaultRepairFee.toString()),
      }))}
    />
  );
}

