'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Award, Zap, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface TopEquipmentDataPoint {
  name: string;
  revenue: number;
  utilization: number;
}

interface TopEquipmentChartProps {
  data: TopEquipmentDataPoint[];
}

export function TopEquipmentChart({ data }: TopEquipmentChartProps) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <Card className="border-slate-200/80 shadow-2xs h-full flex flex-col justify-between">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-blue-600" />
            <CardTitle className="text-sm font-bold text-slate-900">
              Top Revenue Assets & Fleet Utilization
            </CardTitle>
          </div>
          <Badge variant="outline" className="font-mono text-[10px] bg-slate-50 border-slate-200">
            Top {data.length} Categories
          </Badge>
        </div>
        <CardDescription className="text-xs text-slate-500">
          Ranked by monthly gross rental invoicing alongside active site deployment percentage
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 pt-2 flex-1 flex flex-col justify-around">
        <div className="space-y-4">
          {data.map((item, idx) => {
            const revPct = Math.round((item.revenue / maxRevenue) * 100);
            return (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-mono font-bold text-[10px] flex items-center justify-center border border-slate-200">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-slate-800 text-xs">{item.name}</span>
                  </div>

                  <div className="flex items-center gap-3 font-mono">
                    <span className="font-bold text-slate-900 text-xs">{formatCurrency(item.revenue)}/mo</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-mono px-1.5 py-0.5 border ${
                        item.utilization >= 75
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : item.utilization >= 50
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : 'bg-amber-50 text-amber-800 border-amber-300'
                      }`}
                    >
                      <Zap className="h-3 w-3 mr-0.5 inline" />
                      {item.utilization}% Hired
                    </Badge>
                  </div>
                </div>

                {/* Dual Visual Capacity & Revenue Bar */}
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex p-0.5 border border-slate-200/60 shadow-2xs">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-500"
                    style={{ width: `${revPct}%` }}
                    title={`Revenue Share: ${revPct}%`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Insight Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-blue-600" />
            <span>Highest capital efficiency in Centering Sheets & Adjustable Spans</span>
          </span>
          <span className="font-mono text-[10px] text-slate-400">Yield: ~38% Annualized ROI</span>
        </div>
      </CardContent>
    </Card>
  );
}
