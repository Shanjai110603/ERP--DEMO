'use client';

import * as React from 'react';
import { Search, AlertTriangle, ShieldCheck, ArrowUpDown, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { StockProgressBar } from './stock-progress-bar';
import { formatCurrency } from '@/lib/utils';

export interface EquipmentRow {
  id: string;
  sku: string;
  name: string;
  unit: string;
  trackingMode: string;
  yardAvailable: number;
  outOnRent: number;
  underRepair: number;
  lostScrapped: number;
  totalOwned: number;
  lowStockThreshold: number;
  dailyRate: number;
  monthlyRate: number;
}

interface EquipmentStockTableProps {
  items: EquipmentRow[];
}

export function EquipmentStockTable({ items }: EquipmentStockTableProps) {
  const [search, setSearch] = React.useState('');
  const [filterMode, setFilterMode] = React.useState<'ALL' | 'LOW_STOCK' | 'RENTED'>('ALL');

  const filtered = React.useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase());

      if (!matchSearch) return false;

      if (filterMode === 'LOW_STOCK') {
        return item.yardAvailable <= item.lowStockThreshold;
      }
      if (filterMode === 'RENTED') {
        return item.outOnRent > 0;
      }
      return true;
    });
  }, [items, search, filterMode]);

  return (
    <Card className="border-slate-200/80 shadow-2xs">
      <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">Live Yard Stock Inventory & Rates</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">Real-time breakdown of all scaffolding and machinery fleet</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              placeholder="Filter by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs bg-slate-50 border-slate-200"
            />
          </div>

          <div className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              onClick={() => setFilterMode('ALL')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                filterMode === 'ALL' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({items.length})
            </button>
            <button
              onClick={() => setFilterMode('LOW_STOCK')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                filterMode === 'LOW_STOCK' ? 'bg-amber-100 text-amber-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Low Stock
            </button>
            <button
              onClick={() => setFilterMode('RENTED')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                filterMode === 'RENTED' ? 'bg-blue-100 text-blue-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              On Hire
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-2.5 px-4">Item & SKU</th>
                <th className="py-2.5 px-3">Tracking</th>
                <th className="py-2.5 px-4 w-52">Fleet Allocation Bar</th>
                <th className="py-2.5 px-3 text-right">Daily Rate</th>
                <th className="py-2.5 px-3 text-right">Monthly Rate</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    No equipment found matching criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isLowStock = item.yardAvailable <= item.lowStockThreshold;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors h-11">
                      <td className="py-2 px-4">
                        <div className="flex items-center gap-2">
                          {isLowStock && (
                            <span
                              className="h-2 w-2 rounded-full bg-amber-500 animate-pulse-dot"
                              title="Low stock threshold reached!"
                            />
                          )}
                          <div>
                            <span className="font-semibold text-slate-900 block truncate max-w-[200px]" title={item.name}>
                              {item.name}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">{item.sku}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-3">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-700">
                          {item.trackingMode} · {item.unit}
                        </span>
                      </td>

                      <td className="py-2 px-4">
                        <StockProgressBar
                          yardAvailable={item.yardAvailable}
                          outOnRent={item.outOnRent}
                          underRepair={item.underRepair}
                          lostScrapped={item.lostScrapped}
                          totalOwned={item.totalOwned}
                        />
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-medium text-slate-800">
                        {formatCurrency(item.dailyRate)}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-medium text-slate-800">
                        {formatCurrency(item.monthlyRate)}
                      </td>

                      <td className="py-2 px-3 text-center">
                        {isLowStock ? (
                          <Badge variant="warning" className="text-[10px] py-0 px-1.5">
                            Low Stock ({item.yardAvailable})
                          </Badge>
                        ) : (
                          <Badge variant="success" className="text-[10px] py-0 px-1.5">
                            Available ({item.yardAvailable})
                          </Badge>
                        )}
                      </td>

                      <td className="py-2 px-4 text-right">
                        <a
                          href={`/equipment?edit=${item.id}`}
                          className="text-emerald-600 hover:text-emerald-800 font-semibold text-[11px] underline-offset-2 hover:underline"
                        >
                          Manage →
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

