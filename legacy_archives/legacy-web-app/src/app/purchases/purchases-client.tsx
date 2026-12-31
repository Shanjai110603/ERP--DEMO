'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { PackageCheck, Plus, Search, ClipboardCheck, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate, formatCurrency } from '@/lib/utils';
import { createVendorPurchaseAction, submitStockAuditAction } from '@/actions/purchases';

interface PurchasesClientProps {
  purchases: any[];
  equipment: any[];
}

export function PurchasesClient({ purchases, equipment }: PurchasesClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<'PURCHASES' | 'AUDIT'>('PURCHASES');
  const [purchaseModalOpen, setPurchaseModalOpen] = React.useState(false);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  // Purchase Form State
  const [purchaseItems, setPurchaseItems] = React.useState<{ itemId: string; qty: number; unitCost: number }[]>([
    { itemId: equipment[0]?.id || '', qty: 50, unitCost: 1100 },
  ]);

  // Physical Audit State: item map of physical counts
  const [auditCounts, setAuditCounts] = React.useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const item of equipment) {
      map[item.id] = item.yardAvailable;
    }
    return map;
  });

  const handlePurchaseSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);

    const res = await createVendorPurchaseAction({
      vendorName: formData.get('vendorName') as string,
      vendorGstin: formData.get('vendorGstin') as string,
      billNo: formData.get('billNo') as string,
      purchaseDate: formData.get('purchaseDate') as string,
      totalAmount: Number(formData.get('totalAmount')),
      gstAmount: Number(formData.get('gstAmount')),
      items: purchaseItems.filter((i) => i.qty > 0),
    });

    if (res.success) {
      setFeedbackMsg(`Vendor purchase successfully recorded and stock added!`);
      setPurchaseModalOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to record purchase');
    }
  };

  const handleAuditSubmit = async () => {
    setFeedbackMsg(null);
    setFeedbackError(null);

    const payload = equipment.map((item) => ({
      itemId: item.id,
      physicalCount: auditCounts[item.id] !== undefined ? auditCounts[item.id] : item.yardAvailable,
    }));

    const res = await submitStockAuditAction(payload);
    if (res.success) {
      setFeedbackMsg(`Physical Stock Audit complete: ${res.results?.length || 0} variances reconciled and posted.`);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to submit stock audit');
    }
  };

  return (
    <div className="space-y-5">
      {feedbackMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs font-medium flex items-center justify-between">
          <span>{feedbackMsg}</span>
          <button onClick={() => setFeedbackMsg(null)} className="p-1 text-emerald-700 hover:bg-emerald-100 rounded">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {feedbackError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-md text-xs font-medium flex items-center justify-between">
          <span>{feedbackError}</span>
          <button onClick={() => setFeedbackError(null)} className="p-1 text-rose-700 hover:bg-rose-100 rounded">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Stock Purchases & Physical Yard Verification</h2>
          <p className="text-xs text-slate-500">Record supplier equipment procurement and reconcile book stock with physical counts</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              onClick={() => setActiveTab('PURCHASES')}
              className={`px-3 py-1 rounded text-xs font-semibold ${activeTab === 'PURCHASES' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
            >
              Purchases ({purchases.length})
            </button>
            <button
              onClick={() => setActiveTab('AUDIT')}
              className={`px-3 py-1 rounded text-xs font-semibold ${activeTab === 'AUDIT' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
            >
              Physical Audit & Verification
            </button>
          </div>

          {activeTab === 'PURCHASES' ? (
            <Button onClick={() => setPurchaseModalOpen(true)} className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              + Inward Purchase
            </Button>
          ) : (
            <Button onClick={handleAuditSubmit} className="bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold">
              <ClipboardCheck className="mr-1.5 h-3.5 w-3.5" />
              Submit Stock Reconciliation
            </Button>
          )}
        </div>
      </div>

      {activeTab === 'PURCHASES' ? (
        <Card className="border-slate-200/80 shadow-2xs">
          <CardHeader className="p-4 pb-3 border-b border-slate-100 flex items-center justify-between">
            <CardTitle className="text-sm font-bold text-slate-900">Vendor Equipment Procurement Bills</CardTitle>
            <span className="text-xs text-slate-500 font-mono">{purchases.length} Purchase Invoices</span>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Bill No</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-4">Vendor Name</th>
                    <th className="py-2.5 px-3">Vendor GSTIN</th>
                    <th className="py-2.5 px-3 text-right">GST Amount</th>
                    <th className="py-2.5 px-3 text-right">Total Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400">
                        No purchase invoices recorded yet. Click "+ Inward Purchase" to record new equipment.
                      </td>
                    </tr>
                  ) : (
                    purchases.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors h-11">
                        <td className="py-2 px-4 font-mono font-bold text-slate-900">{p.billNo || 'N/A'}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">{formatDate(p.purchaseDate)}</td>
                        <td className="py-2 px-4 font-semibold text-slate-800">{p.vendorName}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">{p.vendorGstin || 'URP'}</td>
                        <td className="py-2 px-3 text-right font-mono text-slate-700">{formatCurrency(p.gstAmount)}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">{formatCurrency(p.totalAmount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Physical Stock Audit Verification Table */
        <Card className="border-slate-200/80 shadow-2xs">
          <CardHeader className="p-4 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900">Physical Stock Count vs. System Book Inventory</CardTitle>
            <p className="text-xs text-slate-500">
              Enter actual counted units on yard floor. Variances are automatically calculated and posted to StockLedger (AUDIT_ADJUST).
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Equipment Item</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3 text-right">System Book Stock</th>
                    <th className="py-2.5 px-3 text-center w-36">Physical Yard Count *</th>
                    <th className="py-2.5 px-3 text-right">Variance Delta</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {equipment.map((item) => {
                    const physical = auditCounts[item.id] !== undefined ? auditCounts[item.id] : item.yardAvailable;
                    const variance = physical - item.yardAvailable;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors h-11">
                        <td className="py-2 px-4 font-semibold text-slate-900">{item.name}</td>
                        <td className="py-2 px-3 font-mono text-slate-500">{item.sku}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                          {item.yardAvailable} {item.unit}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <Input
                            type="number"
                            min="0"
                            value={physical}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10) || 0;
                              setAuditCounts({ ...auditCounts, [item.id]: val });
                            }}
                            className="h-7 text-xs font-mono font-bold text-center w-28 mx-auto"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold">
                          {variance === 0 && <span className="text-emerald-600">0</span>}
                          {variance > 0 && <span className="text-blue-600">+{variance}</span>}
                          {variance < 0 && <span className="text-rose-600">{variance}</span>}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {variance === 0 ? (
                            <Badge variant="success" className="text-[10px] py-0 px-2 font-mono">MATCH</Badge>
                          ) : (
                            <Badge variant="warning" className="text-[10px] py-0 px-2 font-mono">VARIANCE</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inward Purchase Modal */}
      <Dialog open={purchaseModalOpen} onOpenChange={setPurchaseModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Record Vendor Equipment Inward Purchase</DialogTitle>
          </DialogHeader>

          <form onSubmit={handlePurchaseSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Vendor / Supplier Name *</label>
                <Input name="vendorName" placeholder="e.g. Coimbatore Steel Mills Ltd" required className="h-8 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Vendor GSTIN</label>
                <Input name="vendorGstin" placeholder="15-digit GSTIN" className="h-8 text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Vendor Bill No</label>
                <Input name="billNo" placeholder="Bill / Challan #" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Purchase Date *</label>
                <Input
                  name="purchaseDate"
                  type="date"
                  defaultValue={new Date().toISOString().split('T')[0]}
                  required
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Total Bill Amount (₹) *</label>
                <Input name="totalAmount" type="number" step="0.01" required className="h-8 text-xs font-mono font-bold" />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Input GST Amount (₹)</label>
              <Input name="gstAmount" type="number" step="0.01" defaultValue="0" className="h-8 text-xs font-mono" />
            </div>

            {/* Line Items */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                  Equipment Purchased & Inward Stock
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPurchaseItems([...purchaseItems, { itemId: equipment[0]?.id || '', qty: 10, unitCost: 1000 }])}
                  className="h-7 text-xs font-semibold"
                >
                  <Plus className="h-3 w-3 mr-1" /> Add Item Row
                </Button>
              </div>

              <div className="rounded-md border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Equipment Item</th>
                      <th className="py-2 px-2 w-24 text-center">Purchased Qty</th>
                      <th className="py-2 px-2 w-28 text-right">Unit Cost (₹)</th>
                      <th className="py-2 px-2 w-28 text-right">Subtotal (₹)</th>
                      <th className="py-2 px-1 w-10 text-center">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {purchaseItems.map((row, idx) => {
                      const lineSubtotal = (row.qty || 0) * (row.unitCost || 0);

                      return (
                        <tr key={idx} className="h-10">
                          <td className="p-1 px-2">
                            <select
                              value={row.itemId}
                              onChange={(e) => {
                                const newItems = [...purchaseItems];
                                newItems[idx]!.itemId = e.target.value;
                                setPurchaseItems(newItems);
                              }}
                              className="w-full h-8 rounded border border-input bg-background px-2 text-xs"
                            >
                              {equipment.map((eq) => (
                                <option key={eq.id} value={eq.id}>
                                  {eq.name} ({eq.sku}) - {eq.unit}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              min="1"
                              value={row.qty}
                              onChange={(e) => {
                                const newItems = [...purchaseItems];
                                newItems[idx]!.qty = parseInt(e.target.value, 10) || 0;
                                setPurchaseItems(newItems);
                              }}
                              className="h-8 text-xs font-mono font-bold text-center"
                            />
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              step="0.01"
                              value={row.unitCost}
                              onChange={(e) => {
                                const newItems = [...purchaseItems];
                                newItems[idx]!.unitCost = parseFloat(e.target.value) || 0;
                                setPurchaseItems(newItems);
                              }}
                              className="h-8 text-xs font-mono text-right"
                            />
                          </td>

                          <td className="p-1 px-2 text-right font-mono font-bold text-slate-800">
                            {formatCurrency(lineSubtotal)}
                          </td>

                          <td className="p-1 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                if (purchaseItems.length === 1) {
                                  setPurchaseItems([{ itemId: equipment[0]?.id || '', qty: 1, unitCost: 0 }]);
                                } else {
                                  setPurchaseItems(purchaseItems.filter((_, i) => i !== idx));
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100 transition-colors"
                              title="Remove item"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-50 border-t border-slate-200 font-mono text-[11px] font-bold text-slate-800">
                    <tr>
                      <td className="py-2 px-3">Total Inward:</td>
                      <td className="py-2 px-1 text-center text-blue-700 font-bold">
                        {purchaseItems.reduce((acc, i) => acc + (i.qty || 0), 0)} units
                      </td>
                      <td className="py-2 px-2 text-right text-slate-500 font-normal">Calculated Total:</td>
                      <td className="py-2 px-2 text-right text-emerald-800 font-bold">
                        {formatCurrency(purchaseItems.reduce((acc, i) => acc + (i.qty * i.unitCost || 0), 0))}
                      </td>
                      <td className="p-1"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setPurchaseModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">
                Save & Increase Yard Stock
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

