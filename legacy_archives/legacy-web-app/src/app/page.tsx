import { prisma } from '@/lib/db';
import { DashboardClient } from '@/components/dashboard/dashboard-client';
import {
  getDynamicCashFlow,
  getDynamicTopEquipment,
  getDynamicAgingBuckets,
  getDynamicKpiTrends,
} from '@/lib/analytics';
import { EquipmentRow } from '@/components/dashboard/equipment-stock-table';
import { formatCurrency } from '@/lib/utils';
import Decimal from 'decimal.js';

export const revalidate = 0; // Dynamic server component

export default async function DashboardPage() {
  // 1. Fetch all equipment items
  const equipment = await prisma.equipmentItem.findMany({
    where: { isArchived: false },
    orderBy: { totalOwned: 'desc' },
  });

  let totalOwned = 0;
  let totalYard = 0;
  let totalOut = 0;
  let totalRepair = 0;
  let totalLost = 0;

  for (const item of equipment) {
    totalOwned += item.totalOwned;
    totalYard += item.yardAvailable;
    totalOut += item.outOnRent;
    totalRepair += item.underRepair;
    totalLost += item.lostScrapped;
  }

  const fleetUtilizationPct = totalOwned > 0 ? ((totalOut / totalOwned) * 100).toFixed(1) : '0';
  const yardReadyPct = totalOwned > 0 ? ((totalYard / totalOwned) * 100).toFixed(1) : '0';

  // 2. Compute Active Monthly Run-rate Revenue from active batches
  const activeBatches = await prisma.rentalBatch.findMany({
    where: { status: 'ACTIVE' },
  });

  let monthlyRunRate = new Decimal(0);
  for (const b of activeBatches) {
    const daily = new Decimal(b.agreedDailyRate.toString()).times(b.openQty);
    monthlyRunRate = monthlyRunRate.plus(daily.times(30));
  }

  // 3. Compute Total Receivables
  const invoices = await prisma.invoice.findMany();
  let totalReceivables = new Decimal(0);
  for (const inv of invoices) {
    const grand = new Decimal(inv.grandTotal.toString());
    const paid = new Decimal(inv.paidAmount.toString());
    const balance = grand.minus(paid);
    if (balance.greaterThan(0)) {
      totalReceivables = totalReceivables.plus(balance);
    }
  }

  // 4. Compute Caution Deposits Held
  const parties = await prisma.party.findMany();
  let totalCautionDeposits = new Decimal(0);
  for (const p of parties) {
    totalCautionDeposits = totalCautionDeposits.plus(new Decimal(p.cautionDepositBalance.toString()));
  }

  // Flow Diagram Counters
  const activeChallansCount = await prisma.challan.count({
    where: { status: 'DISPATCHED' },
  });
  const openInvoicesCount = invoices.filter(
    (inv) => new Decimal(inv.grandTotal.toString()).minus(new Decimal(inv.paidAmount.toString())).greaterThan(0)
  ).length;
  const repairItemsCount = equipment.reduce((acc, e) => acc + (e.underRepair > 0 ? 1 : 0), 0);

  // 5. Dynamic Analytics Computed from Database
  const [cashFlowData, topEquipmentData, agingData, kpiTrends] = await Promise.all([
    getDynamicCashFlow(6),
    getDynamicTopEquipment(5),
    getDynamicAgingBuckets(),
    getDynamicKpiTrends(
      parseFloat(fleetUtilizationPct),
      monthlyRunRate.toNumber(),
      parseFloat(yardReadyPct),
      totalReceivables.toNumber(),
      totalCautionDeposits.toNumber()
    ),
  ]);

  // Table rows formatting
  const tableRows: EquipmentRow[] = equipment.map((item) => ({
    id: item.id,
    sku: item.sku,
    name: item.name,
    unit: item.unit,
    trackingMode: item.trackingMode,
    yardAvailable: item.yardAvailable,
    outOnRent: item.outOnRent,
    underRepair: item.underRepair,
    lostScrapped: item.lostScrapped,
    totalOwned: item.totalOwned,
    lowStockThreshold: item.lowStockThreshold,
    dailyRate: parseFloat(item.dailyRate.toString()),
    monthlyRate: parseFloat(item.monthlyRate.toString()),
  }));

  // Actionable operational alerts
  const lowStockCount = equipment.filter((i) => i.yardAvailable <= i.lowStockThreshold && i.totalOwned > 0).length;
  const overdueInvoicesCount = invoices.filter((inv) => {
    const isUnpaid = inv.status !== 'PAID';
    const ageDays = (new Date().getTime() - new Date(inv.billingTo).getTime()) / (1000 * 3600 * 24);
    return isUnpaid && ageDays > 30;
  }).length;

  return (
    <DashboardClient
      lowStockCount={lowStockCount}
      totalRepair={totalRepair}
      overdueInvoicesCount={overdueInvoicesCount}
      totalOwned={totalOwned}
      totalYard={totalYard}
      totalOut={totalOut}
      totalLost={totalLost}
      fleetUtilizationPct={fleetUtilizationPct}
      yardReadyPct={yardReadyPct}
      monthlyRunRateFormatted={formatCurrency(monthlyRunRate.toNumber())}
      totalReceivablesFormatted={formatCurrency(totalReceivables.toNumber())}
      totalCautionDepositsFormatted={formatCurrency(totalCautionDeposits.toNumber())}
      activeChallansCount={activeChallansCount}
      activeBatchesCount={activeBatches.length}
      openInvoicesCount={openInvoicesCount}
      repairItemsCount={repairItemsCount}
      cashFlowData={cashFlowData}
      topEquipmentData={topEquipmentData}
      agingData={agingData}
      tableRows={tableRows}
      kpiTrends={kpiTrends}
    />
  );
}
