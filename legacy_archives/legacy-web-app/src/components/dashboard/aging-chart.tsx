'use client';

import * as React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface AgingBucket {
  range: string;
  amount: number;
  color: string;
}

interface AgingChartProps {
  data: AgingBucket[];
}

export function AgingChart({ data }: AgingChartProps) {
  const total = data.reduce((acc, curr) => acc + curr.amount, 0);

  // Gradient configurations for the 4 aging buckets
  const gradientConfigs = [
    { id: 'aging-0', start: '#10B981', end: '#047857' }, // 0-30 days
    { id: 'aging-1', start: '#3B82F6', end: '#1D4ED8' }, // 31-60 days
    { id: 'aging-2', start: '#F59E0B', end: '#B45309' }, // 61-90 days
    { id: 'aging-3', start: '#EF4444', end: '#B91C1C' }, // 90+ days
  ];

  const criticalOverdue = (data[2]?.amount || 0) + (data[3]?.amount || 0);
  const criticalOverduePct = total > 0 ? ((criticalOverdue / total) * 100).toFixed(1) : '0';

  return (
    <Card className="border-slate-200/80 shadow-2xs h-full flex flex-col justify-between">
      <CardHeader className="p-4 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              <CardTitle className="text-sm font-bold text-slate-900">Trade Receivables Aging Breakdown</CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-500">
              Contractor receivables stratified across 0-30, 31-60, 61-90, and 90+ overdue day buckets
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs font-bold text-slate-900 bg-slate-50 border-slate-200">
              Total Due: {formatCurrency(total)}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-1 flex-1 flex flex-col justify-between">
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 15, right: 10, left: -10, bottom: 0 }}>
              <defs>
                {gradientConfigs.map((g) => (
                  <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={g.start} />
                    <stop offset="100%" stopColor={g.end} />
                  </linearGradient>
                ))}
              </defs>

              <CartesianGrid strokeDasharray="4 4" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#CBD5E1" />
              <YAxis
                tick={{ fontSize: 10, fill: '#64748B' }}
                stroke="#CBD5E1"
                tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
              />
              <Tooltip
                wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const row = payload[0]?.payload as AgingBucket;
                    const pct = total > 0 ? ((row.amount / total) * 100).toFixed(1) : '0';
                    return (
                      <div className="rounded-xl border border-slate-700 bg-slate-900/95 backdrop-blur-md px-3.5 py-2.5 text-xs text-white shadow-2xl">
                        <div className="flex items-center justify-between gap-4 mb-1">
                          <span className="font-bold text-slate-100">{row.range}</span>
                          <span className="text-[10px] text-slate-400 font-mono">Bucket Exposure</span>
                        </div>
                        <div className="font-mono text-[12px] space-y-0.5">
                          <p className="text-emerald-400 font-bold">{formatCurrency(row.amount)}</p>
                          <p className="text-slate-400 font-sans text-[11px]">{pct}% of total trade debt</p>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="amount" radius={[6, 6, 0, 0]} barSize={38}>
                {data.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={`url(#aging-${index})`}
                    className="transition-all duration-300 hover:opacity-90 cursor-pointer"
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Bottom Health Indicator Banner */}
        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2 p-2 rounded bg-emerald-50/70 border border-emerald-100 text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold text-[11px] block">Current (0–30d)</span>
              <span className="font-mono text-[10px] text-emerald-700">Healthy Cash Velocity</span>
            </div>
          </div>

          <div className="flex items-center gap-2 p-2 rounded bg-amber-50/70 border border-amber-100 text-amber-900">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold text-[11px] block">Overdue ({criticalOverduePct}%)</span>
              <span className="font-mono text-[10px] text-amber-700">{formatCurrency(criticalOverdue)} Action Required</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
