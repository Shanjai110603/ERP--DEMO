'use client';

import * as React from 'react';
import {
  FileText,
  Truck,
  Building2,
  RotateCcw,
  Receipt,
  Landmark,
  ArrowRight,
  CheckCircle2,
  Wrench,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface RentalFlowDiagramProps {
  activeChallansCount?: number;
  activeBatchesCount?: number;
  unpaidInvoicesCount?: number;
  repairItemsCount?: number;
}

export function RentalFlowDiagram({
  activeChallansCount = 8,
  activeBatchesCount = 14,
  unpaidInvoicesCount = 5,
  repairItemsCount = 3,
}: RentalFlowDiagramProps) {
  const steps = [
    {
      step: '01',
      title: 'Quotation & Rates',
      subtitle: 'Daily & Monthly Terms',
      icon: FileText,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50 border-indigo-200',
      tag: 'Lock Rate Agreement',
      metric: 'Auto-rate match',
    },
    {
      step: '02',
      title: 'Outward Dispatch',
      subtitle: 'Rule 55 Delivery Challan',
      icon: Truck,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50 border-blue-200',
      tag: 'Yard Stock Deducted',
      metric: `${activeChallansCount} Active Dispatches`,
    },
    {
      step: '03',
      title: 'On-Site Holding',
      subtitle: 'Contractor Site Custody',
      icon: Building2,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50 border-amber-200',
      tag: 'Pro-Rata Accrual',
      metric: `${activeBatchesCount} Active Batches`,
    },
    {
      step: '04',
      title: 'Inward Quality Gate',
      subtitle: 'Good / Damaged / Lost',
      icon: RotateCcw,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50 border-purple-200',
      tag: '3-Way Stock Sorting',
      metric: `${repairItemsCount} in Repair Bay`,
    },
    {
      step: '05',
      title: 'Tax Billing (GST)',
      subtitle: 'Pro-Rata + Repair Fees',
      icon: Receipt,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50 border-emerald-200',
      tag: 'SAC 997312 · 18% GST',
      metric: `${unpaidInvoicesCount} Open Invoices`,
    },
    {
      step: '06',
      title: 'Settlement & Ledgers',
      subtitle: 'Double-Entry Postings',
      icon: Landmark,
      color: 'text-teal-600',
      bgColor: 'bg-teal-50 border-teal-200',
      tag: 'A = L + E Reconciled',
      metric: 'Real-time Day Book',
    },
  ];

  return (
    <Card className="border-slate-200/80 shadow-2xs overflow-hidden bg-gradient-to-r from-slate-50 via-white to-slate-50">
      <CardHeader className="p-4 pb-2 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <CardTitle className="text-sm font-bold text-slate-900">
              End-to-End Equipment Rental & Accounting Architecture Flow
            </CardTitle>
          </div>
          <CardDescription className="text-xs text-slate-500">
            Automated stock ledger FIFO synchronization, 3-way return triage, and double-entry general ledger posting pipeline
          </CardDescription>
        </div>

        <Badge variant="outline" className="font-mono text-[10px] bg-slate-100 text-slate-700 w-fit">
          Atomic Transaction Engine (ACID)
        </Badge>
      </CardHeader>

      <CardContent className="p-4">
        {/* Horizontal Flow Diagram Nodes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 relative">
          {steps.map((st, idx) => {
            const Icon = st.icon;
            const isLast = idx === steps.length - 1;

            return (
              <div key={st.step} className="relative group">
                <div
                  className={`p-3 rounded-lg border ${st.bgColor} flex flex-col justify-between h-full transition-all duration-200 hover:shadow-xs hover:border-slate-400 bg-white`}
                >
                  <div>
                    {/* Step badge & icon */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-[10px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                        {st.step}
                      </span>
                      <div className={`p-1.5 rounded-md ${st.bgColor}`}>
                        <Icon className={`h-4 w-4 ${st.color}`} />
                      </div>
                    </div>

                    <h4 className="font-bold text-slate-900 text-xs tracking-tight">{st.title}</h4>
                    <p className="text-[10px] text-slate-500 leading-snug mt-0.5">{st.subtitle}</p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 space-y-1">
                    <span className="inline-block text-[9px] font-semibold uppercase tracking-wider text-slate-600 bg-slate-100/80 px-1.5 py-0.5 rounded">
                      {st.tag}
                    </span>
                    <span className="block font-mono text-[10px] font-bold text-slate-800">
                      {st.metric}
                    </span>
                  </div>
                </div>

                {/* Arrow connector between cards (on large displays) */}
                {!isLast && (
                  <div className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 z-10 w-4 h-4 rounded-full bg-slate-200 text-slate-500 items-center justify-center pointer-events-none shadow-2xs">
                    <ArrowRight className="h-2.5 w-2.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Legend / Flow Rules */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Good Inward ➔ Instant Yard Restock</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Damaged ➔ Workshop Bay + Repair Fee Billed</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Lost / Broken ➔ Replacement Cost Invoiced</span>
            </span>
          </div>

          <span className="font-mono text-[10px] text-slate-400">
            GSTIN: Tamil Nadu (33) · Double-Entry Ledger Enforced
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

