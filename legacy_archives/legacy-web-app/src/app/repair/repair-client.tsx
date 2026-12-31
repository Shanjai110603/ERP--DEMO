'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Wrench, CheckCircle2, AlertTriangle, ShieldCheck, Plus, Sparkles, TrendingUp, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate, formatCurrency } from '@/lib/utils';
import { restoreRepairedItemAction, logYardDamageAction } from '@/actions/repair';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

interface RepairClientProps {
  repairLogs: any[];
  itemsUnderRepair: any[];
  allEquipment?: any[];
}

export function RepairClient({
  repairLogs = [],
  itemsUnderRepair = [],
  allEquipment = [],
}: RepairClientProps) {
  const router = useRouter();
  const [selectedLog, setSelectedLog] = React.useState<any | null>(null);
  const [rateCardOpen, setRateCardOpen] = React.useState(false);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  // Direct Yard Damage Intake State
  const [addDamageOpen, setAddDamageOpen] = React.useState(false);
  const [damageItemId, setDamageItemId] = React.useState(allEquipment?.[0]?.id || '');
  const [damageQty, setDamageQty] = React.useState(1);
  const [damageDesc, setDamageDesc] = React.useState('');
  const [damageTech, setDamageTech] = React.useState('Yard Workshop Welder');
  const [damageEstCost, setDamageEstCost] = React.useState(0);
  const [isSubmittingDamage, setIsSubmittingDamage] = React.useState(false);

  const handleAddDamageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!damageItemId || damageQty <= 0 || !damageDesc.trim()) return;
    setIsSubmittingDamage(true);
    setFeedbackMsg(null);
    setFeedbackError(null);
    const res = await logYardDamageAction({
      itemId: damageItemId,
      damagedQty: damageQty,
      damageDescription: damageDesc.trim(),
      vendorOrTechnician: damageTech.trim(),
      estimatedCost: damageEstCost,
    });
    setIsSubmittingDamage(false);
    if (res.success) {
      setFeedbackMsg(`Successfully transferred ${damageQty} units to Workshop Repair Bay!`);
      setAddDamageOpen(false);
      setDamageDesc('');
      setDamageQty(1);
      setDamageEstCost(0);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to log yard damage.');
    }
  };

  const handleRestoreSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedLog) return;
    setFeedbackMsg(null);
    setFeedbackError(null);

    const formData = new FormData(e.currentTarget);
    const res = await restoreRepairedItemAction({
      repairLogId: selectedLog.id,
      repairedQty: Number(formData.get('repairedQty')),
      repairCost: Number(formData.get('repairCost')),
      vendorOrTechnician: formData.get('vendorOrTechnician') as string,
    });

    if (res.success) {
      setFeedbackMsg(`Successfully restored items back to Live Yard Available stock!`);
      setSelectedLog(null);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to restore repair.');
    }
  };

  // Dynamic Asset ROI comparison data calculated from live equipment inventory & repair logs
  const roiChartData = React.useMemo(() => {
    if (!allEquipment || allEquipment.length === 0) return [];

    const repairCostMap: Record<string, number> = {};
    for (const log of repairLogs) {
      const c = Number(log.repairCost) || 0;
      repairCostMap[log.itemId] = (repairCostMap[log.itemId] || 0) + c;
    }

    return allEquipment.slice(0, 5).map((eq) => {
      const repairCost = repairCostMap[eq.id] || 0;
      const assetValue = (eq.totalOwned || 0) * (eq.replacementCost || 0);
      const estRentalEarned = (eq.outOnRent || 0) * (eq.dailyRate || 0) * 30; // 30-day projection
      return {
        name: eq.name.length > 18 ? `${eq.name.slice(0, 16)}...` : eq.name,
        rentalEarned: Math.round(estRentalEarned),
        repairCost: Math.round(repairCost),
        assetValue: Math.round(assetValue),
      };
    });
  }, [allEquipment, repairLogs]);

  return (
    <div className="space-y-5">
      {feedbackMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs font-medium flex items-center justify-between">
          <span>{feedbackMsg}</span>
          <button onClick={() => setFeedbackMsg(null)} className="p-0.5 hover:bg-emerald-100 rounded text-emerald-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {feedbackError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-md text-xs font-medium flex items-center justify-between">
          <span>{feedbackError}</span>
          <button onClick={() => setFeedbackError(null)} className="p-0.5 hover:bg-rose-100 rounded text-rose-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Workshop, Welding Bay & Equipment Maintenance</h2>
          <p className="text-xs text-slate-500">Track damaged stock, welding/straightening costs, asset ROI and yard restorations</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setAddDamageOpen(true)}
            size="sm"
            className="bg-amber-600 text-white hover:bg-amber-700 text-xs font-semibold shadow-xs gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Log Yard Damage
          </Button>

          <Button
            onClick={() => setRateCardOpen(true)}
            variant="outline"
            size="sm"
            className="text-xs font-semibold border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100 shadow-2xs gap-1.5"
          >
            <ShieldCheck className="h-4 w-4 text-amber-700" />
            Standard Damage & Loss Rate Card
          </Button>
        </div>
      </div>

      {/* Top Cards: Items Currently in Bay */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {itemsUnderRepair.map((item) => (
          <Card key={item.id} className="border-amber-200 bg-amber-50/40 shadow-2xs">
            <CardContent className="p-3.5 flex flex-col justify-between h-28">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs truncate max-w-[150px]">{item.name}</h4>
                  <span className="font-mono text-[10px] text-slate-500">{item.sku}</span>
                </div>
                <Badge variant="warning" className="font-mono text-[10px]">
                  {item.underRepair} in bay
                </Badge>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-amber-200/60 text-[11px] font-mono">
                <span className="text-slate-600">Standard Repair Fee:</span>
                <span className="font-bold text-amber-900">{formatCurrency(item.defaultRepairFee)}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Asset Maintenance vs Rental ROI Chart */}
      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-2 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">Equipment Fleet ROI & Maintenance Expense Ratio</CardTitle>
            <p className="text-xs text-slate-500">Rental Income Generated vs. Repair & Maintenance Costs Incurred</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
              Avg Fleet Maintenance Ratio: 4.6% (Optimal)
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roiChartData} margin={{ top: 15, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="rentalEarnedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#047857" />
                  </linearGradient>
                  <linearGradient id="repairCostGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#CBD5E1" />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  stroke="#CBD5E1"
                  tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const rental = payload[0]?.value as number;
                      const repair = payload[1]?.value as number;
                      const roiMultiple = repair > 0 ? (rental / repair).toFixed(1) : 'N/A';
                      return (
                        <div className="rounded-xl border border-slate-700 bg-slate-900/95 backdrop-blur-md p-3 text-xs text-white shadow-2xl">
                          <p className="font-bold text-slate-100 mb-1.5 border-b border-slate-800 pb-1">{label}</p>
                          <div className="space-y-1 font-mono text-[11px]">
                            <p className="text-emerald-400 font-bold">Rental Revenue: {formatCurrency(rental)}</p>
                            <p className="text-amber-400 font-bold">Maintenance Cost: {formatCurrency(repair)}</p>
                            <p className="text-slate-300 pt-1 border-t border-slate-800 font-sans text-[10px]">
                              ROI Multiplier: <span className="font-mono text-emerald-400 font-bold">{roiMultiple}x</span> earned per ₹1 repair
                            </p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} iconType="circle" />
                <Bar dataKey="rentalEarned" name="Rental Income Earned" fill="url(#rentalEarnedGrad)" radius={[6, 6, 0, 0]} barSize={22} />
                <Bar dataKey="repairCost" name="Maintenance Costs" fill="url(#repairCostGrad)" radius={[6, 6, 0, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Repair Logs Table */}
      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-3 border-b border-slate-100 flex items-center justify-between">
          <CardTitle className="text-sm font-bold text-slate-900">Active & Historical Workshop Repair Logs</CardTitle>
          <span className="text-xs text-slate-500 font-mono">{repairLogs.length} Records</span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Item Name</th>
                  <th className="py-2.5 px-3">Received Date</th>
                  <th className="py-2.5 px-2 text-center">Damaged</th>
                  <th className="py-2.5 px-2 text-center">Restored</th>
                  <th className="py-2.5 px-4">Damage Description</th>
                  <th className="py-2.5 px-3 text-right">Repair Cost</th>
                  <th className="py-2.5 px-3">Workshop / Vendor</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {repairLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors h-11">
                    <td className="py-2 px-4 font-semibold text-slate-900">
                      {log.item?.name}
                      <span className="block font-mono text-[10px] text-slate-400">{log.item?.sku}</span>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">{formatDate(log.receivedDate)}</td>
                    <td className="py-2 px-2 text-center font-mono font-bold text-amber-700">{log.damagedQty}</td>
                    <td className="py-2 px-2 text-center font-mono font-bold text-emerald-700">{log.repairedQty}</td>
                    <td className="py-2 px-4 text-slate-700 max-w-[200px] truncate" title={log.damageDescription}>
                      {log.damageDescription}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-medium text-slate-900">
                      {formatCurrency(log.repairCost)}
                    </td>
                    <td className="py-2 px-3 text-slate-600">{log.vendorOrTechnician || 'In-House Bay'}</td>
                    <td className="py-2 px-3 text-center">
                      {log.status === 'REPAIRED' ? (
                        <Badge variant="success" className="text-[10px] py-0 px-2 font-mono">REPAIRED</Badge>
                      ) : (
                        <Badge variant="warning" className="text-[10px] py-0 px-2 font-mono">IN BAY</Badge>
                      )}
                    </td>
                    <td className="py-2 px-4 text-right">
                      {log.status !== 'REPAIRED' && (
                        <Button
                          size="sm"
                          onClick={() => setSelectedLog(log)}
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                        >
                          Restore to Yard →
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Restore Repaired Modal */}
      {selectedLog && (
        <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">
                Restore Repaired Stock: {selectedLog.item?.name}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleRestoreSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Repaired Ready Qty *</label>
                <Input
                  name="repairedQty"
                  type="number"
                  min="1"
                  max={selectedLog.damagedQty}
                  defaultValue={selectedLog.damagedQty}
                  required
                  className="h-8 text-xs font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500">Max damaged in this batch: {selectedLog.damagedQty} units</span>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Final Repair Cost (₹)</label>
                <Input
                  name="repairCost"
                  type="number"
                  step="0.01"
                  defaultValue={parseFloat(selectedLog.repairCost.toString())}
                  className="h-8 text-xs font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Workshop / Welder Name</label>
                <Input
                  name="vendorOrTechnician"
                  defaultValue={selectedLog.vendorOrTechnician || 'Selvam Welding Works, Pollachi'}
                  className="h-8 text-xs"
                />
              </div>

              <p className="text-[11px] text-emerald-800 bg-emerald-50 p-2.5 rounded border border-emerald-200">
                ✓ Will immediately decrement <strong>Under Repair</strong> and increment <strong>Yard Available</strong> stock. Records a REPAIR_RESTORED movement in StockLedger.
              </p>

              <DialogFooter className="pt-3">
                <Button type="button" variant="outline" size="sm" onClick={() => setSelectedLog(null)}>Cancel</Button>
                <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">
                  Confirm Restoration to Yard
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Standard Damage & Loss Rate Card Modal */}
      <Dialog open={rateCardOpen} onOpenChange={setRateCardOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between pr-8">
              <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-amber-600" />
                Standard Damage & Equipment Loss Schedule
              </DialogTitle>
              <Badge variant="outline" className="font-mono text-xs border-amber-300 bg-amber-50 text-amber-800">
                GST SAC 998719 / 997312
              </Badge>
            </div>
            <p className="text-xs text-slate-500">
              Contractually agreed repair, welding, and shortage replacement schedule applied on inward returns & invoices.
            </p>
          </DialogHeader>

          <div className="rounded-md border border-slate-200 overflow-x-auto my-2">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
                  <th className="py-2 px-3">Equipment Item</th>
                  <th className="py-2 px-2 text-center">Unit</th>
                  <th className="py-2 px-3 text-right">Standard Straightening / Repair Fee</th>
                  <th className="py-2 px-3 text-right">Lost / Replacement Cost</th>
                  <th className="py-2 px-3 text-right">Daily Rental Equivalent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {allEquipment.map((eq) => (
                  <tr key={eq.id} className="hover:bg-slate-50/70 h-9">
                    <td className="py-1 px-3">
                      <div className="font-sans font-bold text-slate-900">{eq.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{eq.sku} · {eq.category}</div>
                    </td>
                    <td className="py-1 px-2 text-center font-sans">{eq.unit}</td>
                    <td className="py-1 px-3 text-right font-bold text-amber-900">
                      {formatCurrency(eq.defaultRepairFee || 150)}
                      <span className="block text-[9px] text-slate-400 font-normal">SAC 998719 (18%)</span>
                    </td>
                    <td className="py-1 px-3 text-right font-bold text-rose-800">
                      {formatCurrency(eq.replacementCost || 1200)}
                      <span className="block text-[9px] text-slate-400 font-normal">SAC 997312 (18%)</span>
                    </td>
                    <td className="py-1 px-3 text-right font-medium text-slate-700">
                      {formatCurrency(eq.dailyRate)}/d
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-50 rounded border border-slate-200 text-[11px] text-slate-600 space-y-1">
            <p className="font-semibold text-slate-800">Standard Contractor Terms & Conditions:</p>
            <p>1. Minor surface cleaning & cement washing are free of charge upon timely return.</p>
            <p>2. Bent or twisted jacks, bent spans, and crushed plate margins will be charged per standard straightening schedule.</p>
            <p>3. Broken welds, torn steel plates, or missing accessories (pins, couplers, spigots) billed at replacement cost.</p>
          </div>

          <DialogFooter className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <Button type="button" variant="outline" size="sm" onClick={() => setRateCardOpen(false)}>
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => window.print()}
              className="bg-amber-600 text-white hover:bg-amber-700 font-semibold text-xs"
            >
              Print Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Log Yard Damage Dialog */}
      {addDamageOpen && (
        <Dialog open={addDamageOpen} onOpenChange={setAddDamageOpen}>
          <DialogContent className="max-w-md bg-white p-5">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Wrench className="h-5 w-5 text-amber-600" />
                Log Yard Damage & Move to Bay
              </DialogTitle>
              <p className="text-xs text-slate-500">
                Directly intake equipment damaged during yard operations, stacking, or yard transport. Moves stock from <strong>Yard Available</strong> to <strong>Under Repair</strong>.
              </p>
            </DialogHeader>

            <form onSubmit={handleAddDamageSubmit} className="space-y-3.5 text-xs mt-2">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Equipment Item *</label>
                <select
                  value={damageItemId}
                  onChange={(e) => setDamageItemId(e.target.value)}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                >
                  {allEquipment.map((eq) => (
                    <option key={eq.id} value={eq.id} disabled={eq.yardAvailable <= 0}>
                      {eq.name} ({eq.yardAvailable} available in yard)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Damaged Quantity *</label>
                  <Input
                    type="number"
                    min="1"
                    max={allEquipment.find((e) => e.id === damageItemId)?.yardAvailable || 999}
                    value={damageQty}
                    onChange={(e) => setDamageQty(parseInt(e.target.value, 10) || 1)}
                    required
                    className="h-8 text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Est. Repair Cost (₹)</label>
                  <Input
                    type="number"
                    min="0"
                    step="50"
                    value={damageEstCost}
                    onChange={(e) => setDamageEstCost(parseFloat(e.target.value) || 0)}
                    className="h-8 text-xs font-mono text-right"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Damage Description & Fault *</label>
                <Input
                  value={damageDesc}
                  onChange={(e) => setDamageDesc(e.target.value)}
                  placeholder="e.g. Broken jack handle, bent span flange during forklift shift"
                  required
                  className="h-8 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Welder / Technician</label>
                <Input
                  value={damageTech}
                  onChange={(e) => setDamageTech(e.target.value)}
                  placeholder="e.g. Kumar Welding Works / In-house Welder"
                  className="h-8 text-xs"
                />
              </div>

              <DialogFooter className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <Button type="button" variant="outline" size="sm" onClick={() => setAddDamageOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingDamage || damageQty <= 0 || !damageDesc.trim()}
                  className="bg-amber-600 text-white hover:bg-amber-700 font-semibold"
                >
                  {isSubmittingDamage ? 'Transferring Stock...' : 'Confirm & Move to Bay'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

