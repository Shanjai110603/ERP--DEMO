'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Boxes,
  LineChart,
  LayoutGrid,
  AlertTriangle,
  Wrench,
  Clock,
  ArrowRight,
  TrendingUp,
  PackageCheck,
  Truck,
  ArrowDown,
  Layers,
  BarChart3,
  Workflow,
  Sparkles,
  Maximize2,
  CheckCircle2,
} from 'lucide-react';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { RentalFlowDiagram } from '@/components/dashboard/rental-flow-diagram';
import { FleetAllocationChart } from '@/components/dashboard/fleet-allocation-chart';
import { CashFlowChart, CashFlowDataPoint } from '@/components/dashboard/cash-flow-chart';
import { TopEquipmentChart, TopEquipmentDataPoint } from '@/components/dashboard/top-equipment-chart';
import { AgingChart, AgingBucket } from '@/components/dashboard/aging-chart';
import { EquipmentStockTable, EquipmentRow } from '@/components/dashboard/equipment-stock-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface KpiTrendsData {
  runRateDelta: string;
  runRateSparkline: { val: number }[];
  receivablesSparkline: { val: number }[];
  utilizationSparkline: { val: number }[];
  yardReadySparkline: { val: number }[];
  depositsSparkline: { val: number }[];
}

export interface DashboardClientProps {
  lowStockCount: number;
  totalRepair: number;
  overdueInvoicesCount: number;
  totalOwned: number;
  totalYard: number;
  totalOut: number;
  totalLost: number;
  fleetUtilizationPct: string;
  yardReadyPct: string;
  monthlyRunRateFormatted: string;
  totalReceivablesFormatted: string;
  totalCautionDepositsFormatted: string;
  activeChallansCount: number;
  activeBatchesCount: number;
  openInvoicesCount: number;
  repairItemsCount: number;
  cashFlowData: CashFlowDataPoint[];
  topEquipmentData: TopEquipmentDataPoint[];
  agingData: AgingBucket[];
  tableRows: EquipmentRow[];
  kpiTrends?: KpiTrendsData;
}

export type DashboardSection = 'ALL' | 'EQUIPMENT' | 'DIAGRAMS';

export function DashboardClient({
  lowStockCount,
  totalRepair,
  overdueInvoicesCount,
  totalOwned,
  totalYard,
  totalOut,
  totalLost,
  fleetUtilizationPct,
  yardReadyPct,
  monthlyRunRateFormatted,
  totalReceivablesFormatted,
  totalCautionDepositsFormatted,
  activeChallansCount,
  activeBatchesCount,
  openInvoicesCount,
  repairItemsCount,
  cashFlowData,
  topEquipmentData,
  agingData,
  tableRows,
  kpiTrends,
}: DashboardClientProps) {
  const [activeSection, setActiveSection] = React.useState<DashboardSection>('EQUIPMENT');

  // Sync with URL query parameter or localStorage on mount
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sectionParam = params.get('section')?.toUpperCase();
      if (sectionParam === 'EQUIPMENT' || sectionParam === 'DIAGRAMS' || sectionParam === 'ALL') {
        setActiveSection(sectionParam as DashboardSection);
      } else {
        const saved = localStorage.getItem('dashboard_active_section');
        if (saved === 'EQUIPMENT' || saved === 'DIAGRAMS' || saved === 'ALL') {
          setActiveSection(saved as DashboardSection);
        }
      }
    }
  }, []);

  const handleSectionChange = (section: DashboardSection) => {
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      localStorage.setItem('dashboard_active_section', section);
      const url = new URL(window.location.href);
      if (section === 'ALL') {
        url.searchParams.delete('section');
      } else {
        url.searchParams.set('section', section.toLowerCase());
      }
      window.history.replaceState({}, '', url.toString());
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Real-Time Operational Action Center */}
      {(lowStockCount > 0 || totalRepair > 0 || overdueInvoicesCount > 0) && (
        <div className="bg-slate-900 text-white rounded-xl p-4 shadow-sm border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Yard Operational Priority Alerts
              </h4>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Live Fleet Diagnostics
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {/* Low Yard Stock Alert */}
            <div className="bg-slate-800/80 rounded-lg p-3 border border-slate-700/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded bg-amber-500/20 text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-white text-[13px]">
                    {lowStockCount} Low Yard Stock {lowStockCount === 1 ? 'Item' : 'Items'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Below buffer re-order threshold
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleSectionChange('EQUIPMENT')}
                className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer"
              >
                Stock <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {/* Equipment in Repair Bay Alert */}
            <div className="bg-slate-800/80 rounded-lg p-3 border border-slate-700/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded bg-rose-500/20 text-rose-400">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-white text-[13px]">
                    {totalRepair} Units Under Repair
                  </div>
                  <div className="text-[11px] text-slate-400">
                    In workshop bay for welding & straight
                  </div>
                </div>
              </div>
              <Link
                href="/repair"
                className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
              >
                Bay <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Overdue Receivables Alert */}
            <div className="bg-slate-800/80 rounded-lg p-3 border border-slate-700/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded bg-emerald-500/20 text-emerald-400">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-white text-[13px]">
                    {overdueInvoicesCount} Overdue {overdueInvoicesCount === 1 ? 'Invoice' : 'Invoices'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Pending payment past 30 days
                  </div>
                </div>
              </div>
              <Link
                href="/invoices"
                className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
              >
                Bills <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 5 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiCard
          title="Fleet Utilization"
          value={`${fleetUtilizationPct}%`}
          subtitle={`${totalOut} of ${totalOwned} on site`}
          delta="+8.4% MoM"
          isPositive={true}
          color="#2563EB"
          sparklineData={kpiTrends?.utilizationSparkline || [{ val: 45 }, { val: 52 }, { val: 58 }, { val: 62 }, { val: parseFloat(fleetUtilizationPct) }]}
        />

        <KpiCard
          title="Monthly Run-Rate"
          value={monthlyRunRateFormatted}
          subtitle="Contracted rental income"
          delta={kpiTrends?.runRateDelta || "+12.6% MoM"}
          isPositive={!kpiTrends?.runRateDelta?.startsWith('-')}
          color="#059669"
          sparklineData={kpiTrends?.runRateSparkline || [{ val: 180 }, { val: 210 }, { val: 240 }, { val: 275 }, { val: 310 }]}
        />

        <KpiCard
          title="Yard Stock Ready"
          value={`${yardReadyPct}%`}
          subtitle={`${totalYard} ready for dispatch`}
          delta="-3.1% MoM"
          isPositive={false}
          color="#0284C7"
          sparklineData={kpiTrends?.yardReadySparkline || [{ val: 65 }, { val: 60 }, { val: 58 }, { val: 54 }, { val: parseFloat(yardReadyPct) }]}
        />

        <KpiCard
          title="Total Receivables"
          value={totalReceivablesFormatted}
          subtitle="Pending customer bills"
          delta="-5.2% MoM"
          isPositive={true}
          color="#D97706"
          sparklineData={kpiTrends?.receivablesSparkline || [{ val: 190 }, { val: 170 }, { val: 160 }, { val: 145 }, { val: 125 }]}
        />

        <KpiCard
          title="Caution Deposits Held"
          value={totalCautionDepositsFormatted}
          subtitle="Security liability held"
          delta="+₹45k Added"
          isPositive={true}
          color="#7C3AED"
          sparklineData={kpiTrends?.depositsSparkline || [{ val: 150 }, { val: 180 }, { val: 200 }, { val: 220 }, { val: 235 }]}
        />
      </div>

      {/* ========================================================================= */}
      {/* SECTION SELECTOR / SEGMENTED CONTROL */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-2.5 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sticky top-16 z-20 backdrop-blur-md bg-white/95">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 pl-1 hidden sm:inline">
            View Section:
          </span>
          <div className="inline-flex rounded-lg border border-black/[0.08] bg-black/[0.04] p-0.5 text-xs">
            {/* 1. Equipments & Stock Tab */}
            <button
              onClick={() => handleSectionChange('EQUIPMENT')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md font-semibold text-xs transition-all ${
                activeSection === 'EQUIPMENT'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-black/[0.03]'
              }`}
            >
              <Boxes className="h-3.5 w-3.5" />
              <span>Equipments &amp; Yard Stock</span>
              <span
                className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  activeSection === 'EQUIPMENT'
                    ? 'bg-black/[0.06] text-slate-700'
                    : 'bg-black/[0.04] text-slate-500'
                }`}
              >
                {tableRows.length}
              </span>
            </button>

            {/* 2. Diagrams & Analytics Tab */}
            <button
              onClick={() => handleSectionChange('DIAGRAMS')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md font-semibold text-xs transition-all ${
                activeSection === 'DIAGRAMS'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-black/[0.03]'
              }`}
            >
              <LineChart className="h-3.5 w-3.5" />
              <span>Diagrams &amp; Analytics</span>
              <span
                className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  activeSection === 'DIAGRAMS'
                    ? 'bg-black/[0.06] text-slate-700'
                    : 'bg-black/[0.04] text-slate-500'
                }`}
              >
                5 Models
              </span>
            </button>

            {/* 3. Both Sections (Separated) */}
            <button
              onClick={() => handleSectionChange('ALL')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold text-xs transition-all ${
                activeSection === 'ALL'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-black/[0.03]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>All Sections</span>
            </button>
          </div>
        </div>

        {/* Quick section jumps when both sections are shown */}
        {activeSection === 'ALL' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[11px] text-slate-400 font-medium">Jump to:</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => scrollToSection('equipments-section')}
              className="h-7 text-[11px] font-semibold text-slate-700 border-slate-200 hover:bg-slate-50"
            >
              <Boxes className="h-3 w-3 mr-1 text-blue-600" />
              Equipments ↓
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => scrollToSection('diagrams-section')}
              className="h-7 text-[11px] font-semibold text-slate-700 border-slate-200 hover:bg-slate-50"
            >
              <Workflow className="h-3 w-3 mr-1 text-indigo-600" />
              Diagrams ↓
            </Button>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: EQUIPMENTS & YARD STOCK */}
      {/* ========================================================================= */}
      {(activeSection === 'EQUIPMENT' || activeSection === 'ALL') && (
        <section
          id="equipments-section"
          className={`space-y-4 transition-all duration-300 ${
            activeSection === 'ALL'
              ? 'p-5 bg-slate-50/70 rounded-2xl border border-slate-200/80 shadow-2xs'
              : ''
          }`}
        >
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200/80">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs">
                <Boxes className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    Live Equipment Fleet & Yard Stock
                  </h3>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-bold">
                    {tableRows.length} Items Listed
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time physical yard stock counts, site allocation progress, rental hire rates & buffer thresholds
                </p>
              </div>
            </div>

            {/* Quick Fleet Allocation Summary Pill Bar */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 shadow-2xs text-[11px] font-mono">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-slate-500 font-sans">Ready:</span>
                <strong className="text-slate-900">{totalYard}</strong>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 shadow-2xs text-[11px] font-mono">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                <span className="text-slate-500 font-sans">On Hire:</span>
                <strong className="text-slate-900">{totalOut}</strong>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 shadow-2xs text-[11px] font-mono">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                <span className="text-slate-500 font-sans">Repair:</span>
                <strong className="text-slate-900">{totalRepair}</strong>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 shadow-2xs text-[11px] font-mono">
                <span className="text-slate-500 font-sans">Total Owned:</span>
                <strong className="text-slate-900">{totalOwned}</strong>
              </div>
              {activeSection === 'ALL' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSectionChange('EQUIPMENT')}
                  className="h-7 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-semibold"
                  title="View only the Equipment Fleet"
                >
                  <Maximize2 className="h-3 w-3 mr-1" />
                  Focus
                </Button>
              )}
            </div>
          </div>

          {/* Live Equipment Stock Master Table */}
          <EquipmentStockTable items={tableRows} />
        </section>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: OPERATIONAL & BUSINESS DIAGRAMS */}
      {/* ========================================================================= */}
      {(activeSection === 'DIAGRAMS' || activeSection === 'ALL') && (
        <section
          id="diagrams-section"
          className={`space-y-5 transition-all duration-300 ${
            activeSection === 'ALL'
              ? 'p-5 bg-slate-50/70 rounded-2xl border border-slate-200/80 shadow-2xs mt-4'
              : ''
          }`}
        >
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200/80">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-xs">
                <LineChart className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    Operational Diagrams & Visual Analytics
                  </h3>
                  <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] font-bold">
                    5 Visual Analytical Models
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lifecycle process architecture, fleet distribution donut, 6-month cash-flow, and aging debt diagnostics
                </p>
              </div>
            </div>

            {/* Quick Analytics Summary Pill Bar */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 shadow-2xs text-[11px] font-mono">
                <Workflow className="h-3 w-3 text-indigo-500" />
                <span className="text-slate-500 font-sans">Active Batches:</span>
                <strong className="text-slate-900">{activeBatchesCount}</strong>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 shadow-2xs text-[11px] font-mono">
                <Truck className="h-3 w-3 text-blue-500" />
                <span className="text-slate-500 font-sans">Dispatches:</span>
                <strong className="text-slate-900">{activeChallansCount}</strong>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 shadow-2xs text-[11px] font-mono">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                <span className="text-slate-500 font-sans">Utilization:</span>
                <strong className="text-slate-900">{fleetUtilizationPct}%</strong>
              </div>
              {activeSection === 'ALL' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSectionChange('DIAGRAMS')}
                  className="h-7 text-xs text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-semibold"
                  title="View only the Diagrams"
                >
                  <Maximize2 className="h-3 w-3 mr-1" />
                  Focus
                </Button>
              )}
            </div>
          </div>

          {/* Diagram 1: Equipment Rental & Accounting Architecture Process Flow */}
          <RentalFlowDiagram
            activeChallansCount={activeChallansCount}
            activeBatchesCount={activeBatchesCount}
            unpaidInvoicesCount={openInvoicesCount}
            repairItemsCount={repairItemsCount}
          />

          {/* Diagram 2 & 3: Fleet Allocation Donut & 6-Month Cash-Flow */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-1">
              <FleetAllocationChart
                yardAvailable={totalYard}
                outOnRent={totalOut}
                underRepair={totalRepair}
                lostScrapped={totalLost}
              />
            </div>

            <div className="lg:col-span-2">
              <CashFlowChart data={cashFlowData} />
            </div>
          </div>

          {/* Diagram 4 & 5: Top Equipment Revenue & Receivables Aging */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <TopEquipmentChart data={topEquipmentData} />
            <AgingChart data={agingData} />
          </div>
        </section>
      )}
    </div>
  );
}
