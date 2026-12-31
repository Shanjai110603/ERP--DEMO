'use client';

import * as React from 'react';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  title: string;
  value: string;
  subtitle: string;
  delta: string;
  isPositive: boolean;
  color: string;
  sparklineData: { val: number }[];
}

export function KpiCard({
  title,
  value,
  subtitle,
  delta,
  isPositive,
  color,
  sparklineData,
}: KpiCardProps) {
  const gradId = `grad-${title.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <Card className="relative overflow-hidden fluent-card-elevation bg-white">
      <CardContent className="p-4 flex flex-col justify-between h-32">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
            <h3 className="mt-1 text-2xl font-black tracking-tight text-slate-900 font-tabular">{value}</h3>
          </div>
          <div className="flex items-center gap-1">
            <Badge
              variant="outline"
              className={cn(
                'text-[10px] font-bold px-1.5 py-0.5 border',
                isPositive
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              )}
            >
              {isPositive ? <ArrowUpRight className="h-3 w-3 mr-0.5" /> : <ArrowDownRight className="h-3 w-3 mr-0.5" />}
              {delta}
            </Badge>
          </div>
        </div>

        <div className="flex items-end justify-between mt-2">
          <p className="text-[11px] text-slate-500 font-medium">{subtitle}</p>
          <div className="w-24 h-10">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparklineData}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.45} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="val"
                  stroke={color}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill={`url(#${gradId})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
