'use client';

import * as React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, ArrowUpRight } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface CashFlowDataPoint {
  month: string;
  billedRevenue: number;
  cashCollected: number;
  repairExpenses: number;
}

interface CashFlowChartProps {
  data: CashFlowDataPoint[];
}

export function CashFlowChart({ data }: CashFlowChartProps) {
  const totalBilled = data.reduce((acc, d) => acc + d.billedRevenue, 0);
  const totalCollected = data.reduce((acc, d) => acc + d.cashCollected, 0);
  const totalRepairs = data.reduce((acc, d) => acc + d.repairExpenses, 0);
  const realizationRate = totalBilled > 0 ? ((totalCollected / totalBilled) * 100).toFixed(1) : '0';

  return (
    <Card className="border-slate-200/80 shadow-2xs h-full flex flex-col justify-between">
      <CardHeader className="p-4 pb-2 border-b border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              <CardTitle className="text-sm font-bold text-slate-900">
                Revenue & Collections Cash-Flow (6-Month Trend)
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-500">
              Contracted rental billings vs. actual cash/UPI collections vs. workshop repair overhead
            </CardDescription>
          </div>

          {/* Quick Aggregate Stats Strip */}
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[10px] bg-emerald-50 text-emerald-800 border-emerald-200 px-2 py-0.5">
              <ArrowUpRight className="h-3 w-3 mr-0.5 text-emerald-600 inline" />
              {realizationRate}% Cash Realized
            </Badge>
          </div>
        </div>

        {/* 3 Metric Pills */}
        <div className="grid grid-cols-3 gap-2 mt-3 pt-2 border-t border-slate-100 font-mono text-xs">
          <div className="p-2 rounded bg-slate-50 border border-slate-100">
            <span className="text-[10px] text-slate-500 font-sans block">Total 6M Invoiced</span>
            <span className="font-bold text-blue-700 text-sm">{formatCurrency(totalBilled)}</span>
          </div>
          <div className="p-2 rounded bg-slate-50 border border-slate-100">
            <span className="text-[10px] text-slate-500 font-sans block">Total Cash Inflow</span>
            <span className="font-bold text-emerald-700 text-sm">{formatCurrency(totalCollected)}</span>
          </div>
          <div className="p-2 rounded bg-slate-50 border border-slate-100">
            <span className="text-[10px] text-slate-500 font-sans block">Repair Overhead</span>
            <span className="font-bold text-amber-700 text-sm">{formatCurrency(totalRepairs)}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-2 flex-1">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 15, right: 10, left: -5, bottom: 0 }}>
              <defs>
                <linearGradient id="billedRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity={1} />
                  <stop offset="100%" stopColor="#1D4ED8" stopOpacity={0.85} />
                </linearGradient>
                <linearGradient id="cashCollectedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={1} />
                  <stop offset="100%" stopColor="#047857" stopOpacity={0.85} />
                </linearGradient>
                <linearGradient id="repairExpensesArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="4 4" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#CBD5E1" axisLine={{ stroke: '#CBD5E1' }} />
              <YAxis
                tick={{ fontSize: 10, fill: '#64748B' }}
                stroke="#CBD5E1"
                axisLine={{ stroke: '#CBD5E1' }}
                tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
              />
              <Tooltip
                wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const billed = (payload[0]?.value as number) || 0;
                    const cash = (payload[1]?.value as number) || 0;
                    const repair = (payload[2]?.value as number) || 0;
                    const margin = cash - repair;
                    return (
                      <div className="rounded-xl border border-slate-700 bg-slate-900/95 backdrop-blur-md p-3.5 text-xs text-white shadow-2xl min-w-[220px]">
                        <p className="font-bold text-slate-100 mb-2 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                          <span>{label} Operational Run</span>
                          <span className="text-[10px] text-slate-400 font-mono font-normal">Active Cycle</span>
                        </p>
                        <div className="space-y-1.5 font-mono text-[11px]">
                          <div className="flex justify-between items-center text-blue-400">
                            <span className="font-sans flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-blue-500" />
                              Billed Rental Revenue:
                            </span>
                            <span className="font-bold">{formatCurrency(billed)}</span>
                          </div>
                          <div className="flex justify-between items-center text-emerald-400">
                            <span className="font-sans flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Cash/UPI Realized:
                            </span>
                            <span className="font-bold">{formatCurrency(cash)}</span>
                          </div>
                          <div className="flex justify-between items-center text-amber-400">
                            <span className="font-sans flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-amber-500" />
                              Workshop Repairs:
                            </span>
                            <span className="font-bold">{formatCurrency(repair)}</span>
                          </div>
                          <div className="pt-1.5 border-t border-slate-800 flex justify-between items-center text-slate-200 font-bold">
                            <span className="font-sans text-[10px] uppercase tracking-wider text-slate-400">Net Operational Cash:</span>
                            <span className={margin >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              {formatCurrency(margin)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 10 }}
                iconType="circle"
              />
              <Bar
                dataKey="billedRevenue"
                name="Billed Revenue"
                fill="url(#billedRevenueGrad)"
                radius={[6, 6, 0, 0]}
                barSize={18}
              />
              <Bar
                dataKey="cashCollected"
                name="Cash Realized"
                fill="url(#cashCollectedGrad)"
                radius={[6, 6, 0, 0]}
                barSize={18}
              />
              <Area
                type="monotone"
                dataKey="repairExpenses"
                fill="url(#repairExpensesArea)"
                stroke="none"
              />
              <Line
                type="monotone"
                dataKey="repairExpenses"
                name="Maintenance Overhead"
                stroke="#F59E0B"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#F59E0B', stroke: '#FFFFFF', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
