'use client';

import * as React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Layers } from 'lucide-react';

interface FleetAllocationProps {
  yardAvailable: number;
  outOnRent: number;
  underRepair: number;
  lostScrapped: number;
}

export function FleetAllocationChart({
  yardAvailable,
  outOnRent,
  underRepair,
  lostScrapped,
}: FleetAllocationProps) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  const total = yardAvailable + outOnRent + underRepair + lostScrapped;
  const utilization = total > 0 ? ((outOnRent / total) * 100).toFixed(1) : '0';

  const data = [
    { name: 'Yard Available', value: yardAvailable, colorStart: '#10B981', colorEnd: '#047857', id: 'yard' },
    { name: 'Out on Rent', value: outOnRent, colorStart: '#3B82F6', colorEnd: '#1D4ED8', id: 'rent' },
    { name: 'Under Repair', value: underRepair, colorStart: '#F59E0B', colorEnd: '#B45309', id: 'repair' },
    { name: 'Lost / Scrapped', value: lostScrapped, colorStart: '#EF4444', colorEnd: '#B91C1C', id: 'lost' },
  ];

  const activeItem = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <Card className="border-slate-200/80 shadow-2xs h-full flex flex-col justify-between">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-blue-600" />
            <CardTitle className="text-sm font-bold text-slate-900">Fleet Stock Allocation</CardTitle>
          </div>
          <Badge variant="outline" className="font-mono text-[10px] bg-slate-50 border-slate-200">
            {total.toLocaleString('en-IN')} Total Units
          </Badge>
        </div>
        <CardDescription className="text-xs text-slate-500">
          Distribution across yard storage, contractor sites & workshop bays
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 pt-1 flex-1 flex flex-col justify-between">
        <div className="relative h-64 w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                {data.map((item) => (
                  <linearGradient key={`grad-${item.id}`} id={`grad-${item.id}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={item.colorStart} />
                    <stop offset="100%" stopColor={item.colorEnd} />
                  </linearGradient>
                ))}
              </defs>
              <Tooltip
                wrapperStyle={{ zIndex: 100, pointerEvents: 'none' }}
                offset={20}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0];
                    const val = item?.value as number;
                    const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0';
                    return (
                      <div className="rounded-lg border border-slate-700 bg-slate-900/95 backdrop-blur-xs px-3.5 py-2 text-xs text-white shadow-2xl z-50">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: item.payload?.colorStart }}
                          />
                          <span className="font-bold text-slate-200">{item?.name}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px]">
                          <span className="text-emerald-400 font-bold">{val.toLocaleString('en-IN')} units</span>
                          <span className="text-slate-400 font-sans">({pct}% of total fleet)</span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={72}
                outerRadius={96}
                paddingAngle={4}
                cornerRadius={6}
                dataKey="value"
                isAnimationActive={true}
                onMouseEnter={(_, idx) => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {data.map((entry, idx) => (
                  <Cell
                    key={`cell-${entry.id}`}
                    fill={`url(#grad-${entry.id})`}
                    stroke="#FFFFFF"
                    strokeWidth={hoveredIndex === idx ? 3 : 2}
                    className="transition-all duration-300 hover:opacity-90 cursor-pointer"
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Concentric Frosted Center Gauge Callout (z-10 keeps it underneath z-100 tooltip) */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="w-28 h-28 rounded-full border border-slate-200/90 bg-white/95 shadow-inner backdrop-blur-xs flex flex-col items-center justify-center p-2 text-center transition-all duration-200">
              {activeItem ? (
                <>
                  <div className="flex items-center gap-1 mb-0.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: activeItem.colorStart }}
                    />
                    <span className="text-[10px] font-bold text-slate-700 truncate max-w-[80px]">
                      {activeItem.name}
                    </span>
                  </div>
                  <span className="text-lg font-black text-slate-900 font-tabular tracking-tight leading-none">
                    {activeItem.value.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[9px] font-semibold text-slate-500 font-mono mt-0.5">
                    {total > 0 ? ((activeItem.value / total) * 100).toFixed(1) : '0'}% of fleet
                  </span>
                </>
              ) : (
                <>
                  <span className="text-2xl font-black text-slate-900 font-tabular tracking-tight leading-none">
                    {utilization}%
                  </span>
                  <span className="text-[9px] font-bold text-blue-700 uppercase tracking-widest mt-1">
                    Fleet Hired
                  </span>
                  <span className="text-[9px] text-slate-400 font-mono mt-0.5">
                    {outOnRent.toLocaleString('en-IN')} on rent
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Enhanced Micro-Indicator Legend */}
        <div className="grid grid-cols-2 gap-2 mt-2 pt-3 border-t border-slate-100 text-xs">
          {data.map((item, idx) => {
            const pct = total > 0 ? ((item.value / total) * 100).toFixed(0) : '0';
            const isHovered = hoveredIndex === idx;
            return (
              <div
                key={item.name}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`flex items-center justify-between p-2 rounded-md border transition-all cursor-pointer ${
                  isHovered
                    ? 'bg-slate-100/90 border-slate-300 shadow-xs'
                    : 'bg-slate-50/80 border-slate-100 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full shadow-2xs shrink-0 transition-transform ${
                      isHovered ? 'scale-125' : ''
                    }`}
                    style={{ backgroundColor: item.colorStart }}
                  />
                  <span className="text-slate-700 text-[11px] font-semibold truncate max-w-[85px]">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span className="font-bold text-slate-900">{item.value.toLocaleString('en-IN')}</span>
                  <span className="text-[10px] text-slate-400 bg-white px-1 py-0.5 rounded border border-slate-200/60 font-sans">
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
