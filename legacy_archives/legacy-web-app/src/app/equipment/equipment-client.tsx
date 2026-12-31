'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus, Search, Filter, Wrench, Trash2, Edit3, ShieldAlert, Archive, Package, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { StockProgressBar } from '@/components/dashboard/stock-progress-bar';
import { formatCurrency } from '@/lib/utils';
import { createEquipmentAction, updateEquipmentAction, deleteEquipmentAction, createKitAction, deleteKitAction } from '@/actions/equipment';

interface EquipmentClientProps {
  initialItems: any[];
  taxGroups: any[];
  kits: any[];
}

export function EquipmentClient({
  initialItems = [],
  taxGroups = [],
  kits = [],
}: EquipmentClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editIdParam = searchParams.get('edit');

  const [search, setSearch] = React.useState('');
  const [activeTab, setActiveTab] = React.useState<'ITEMS' | 'KITS'>('ITEMS');
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [editItem, setEditItem] = React.useState<any | null>(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = React.useState<any | null>(null);
  const [addKitModalOpen, setAddKitModalOpen] = React.useState(false);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  // Kit creation state
  const [kitName, setKitName] = React.useState('');
  const [kitDescription, setKitDescription] = React.useState('');
  const [kitLines, setKitLines] = React.useState<{ itemId: string; defaultQty: number }[]>([
    { itemId: initialItems?.[0]?.id || '', defaultQty: 50 },
  ]);

  const handleAddKitLine = () => {
    setKitLines([...kitLines, { itemId: initialItems[0]?.id || '', defaultQty: 20 }]);
  };

  const handleRemoveKitLine = (index: number) => {
    setKitLines(kitLines.filter((_, i) => i !== index));
  };

  const handleKitLineChange = (index: number, field: 'itemId' | 'defaultQty', val: any) => {
    const updated = [...kitLines];
    updated[index] = { ...updated[index]!, [field]: val };
    setKitLines(updated);
  };

  const handleCreateKitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    if (!kitName.trim()) {
      setFeedbackError('Kit bundle name is required');
      return;
    }
    const validLines = kitLines.filter((l) => l.itemId && l.defaultQty > 0);
    if (validLines.length === 0) {
      setFeedbackError('Please add at least one valid equipment item with quantity > 0');
      return;
    }
    const res = await createKitAction({
      name: kitName.trim(),
      description: kitDescription.trim() || undefined,
      lines: validLines,
    });
    if (res.success) {
      setFeedbackMsg(`Successfully created kit bundle "${res.kit?.name}"!`);
      setAddKitModalOpen(false);
      setKitName('');
      setKitDescription('');
      setKitLines([{ itemId: initialItems[0]?.id || '', defaultQty: 50 }]);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to create kit');
    }
  };

  const handleDeleteKit = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete kit template "${name}"?`)) return;
    setFeedbackMsg(null);
    setFeedbackError(null);
    const res = await deleteKitAction(id);
    if (res.success) {
      setFeedbackMsg(`Kit "${name}" was deleted successfully.`);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to delete kit');
    }
  };

  // Auto-open edit modal if ?edit=id is in URL
  React.useEffect(() => {
    if (editIdParam) {
      const found = initialItems.find((i) => i.id === editIdParam);
      if (found) setEditItem(found);
    }
  }, [editIdParam, initialItems]);

  const filteredItems = React.useMemo(() => {
    return initialItems.filter(
      (item) =>
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase())
    );
  }, [initialItems, search]);

  const handleAddSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);
    const res = await createEquipmentAction(formData);
    if (res.success) {
      setFeedbackMsg(`Successfully added equipment "${res.item?.name}"!`);
      setAddModalOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to create item');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);
    const res = await updateEquipmentAction(formData);
    if (res.success) {
      setFeedbackMsg(`Successfully updated "${res.item?.name}"!`);
      setEditItem(null);
      router.push('/equipment');
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to update item');
    }
  };

  const handleDelete = async (id: string) => {
    setFeedbackMsg(null);
    setFeedbackError(null);
    const res = await deleteEquipmentAction(id);
    if (res.success) {
      setFeedbackMsg(`Item successfully ${res.result?.action === 'ARCHIVED' ? 'archived' : 'deleted'}!`);
      setDeleteConfirmItem(null);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Delete failed');
      setDeleteConfirmItem(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Feedback Messages */}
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

      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Equipment Master & Kit Packages</h2>
          <p className="text-xs text-slate-500">Manage individual equipment items, hire rates, stock levels, and shuttering kits</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              onClick={() => setActiveTab('ITEMS')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                activeTab === 'ITEMS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Equipment Items ({initialItems.length})
            </button>
            <button
              onClick={() => setActiveTab('KITS')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                activeTab === 'KITS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Equipment Kits ({kits.length})
            </button>
          </div>

          {activeTab === 'ITEMS' ? (
            <Button
              onClick={() => setAddModalOpen(true)}
              className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold shadow-xs"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              + Add Equipment
            </Button>
          ) : (
            <Button
              onClick={() => setAddKitModalOpen(true)}
              className="bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold shadow-xs"
            >
              <Package className="mr-1.5 h-3.5 w-3.5" />
              + Create Kit
            </Button>
          )}
        </div>
      </div>

      {activeTab === 'ITEMS' ? (
        <Card className="border-slate-200/80 shadow-2xs">
          <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative w-72">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search by equipment name or SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 pl-8 text-xs bg-slate-50 border-slate-200"
              />
            </div>
            <span className="text-xs text-slate-500 font-mono">Showing {filteredItems.length} active items</span>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Item & SKU</th>
                    <th className="py-2.5 px-3">Unit / Mode</th>
                    <th className="py-2.5 px-4 w-48">Stock Distribution</th>
                    <th className="py-2.5 px-3 text-right">Daily Rate</th>
                    <th className="py-2.5 px-3 text-right">Monthly Rate</th>
                    <th className="py-2.5 px-3 text-right">Min Days</th>
                    <th className="py-2.5 px-3 text-right">Replace Cost</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors h-11">
                      <td className="py-2 px-4">
                        <div className="flex items-center gap-2">
                          {item.yardAvailable <= item.lowStockThreshold && (
                            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse-dot" title="Low stock threshold!" />
                          )}
                          <div>
                            <span className="font-semibold text-slate-900 block truncate max-w-[200px]" title={item.name}>
                              {item.name}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">{item.sku}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-3 font-mono text-slate-600">
                        {item.unit} · {item.trackingMode}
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

                      <td className="py-2 px-3 text-right font-mono text-slate-600">
                        {item.minRentalDays}d
                      </td>

                      <td className="py-2 px-3 text-right font-mono text-slate-600">
                        {formatCurrency(item.replacementCost)}
                      </td>

                      <td className="py-2 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setEditItem(item)}
                            className="p-1 text-slate-600 hover:text-blue-600 rounded hover:bg-slate-100"
                            title="Edit Equipment Rates & Stock"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmItem(item)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100"
                            title="Delete or Archive Item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* KITS TAB */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {kits.map((kit) => (
            <Card key={kit.id} className="border-slate-200 shadow-2xs">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold text-slate-900">{kit.name}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {kit.lines.length} Items Bundled
                    </Badge>
                    <button
                      onClick={() => handleDeleteKit(kit.id, kit.name)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100 transition-colors"
                      title="Delete Kit Template"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {kit.description && <p className="text-xs text-slate-500 mt-1">{kit.description}</p>}
              </CardHeader>
              <CardContent className="p-4 pt-2">
                <div className="rounded-md border border-slate-100 bg-slate-50 p-2.5 divide-y divide-slate-200 text-xs">
                  {kit.lines.map((line: any) => (
                    <div key={line.id} className="py-1.5 flex justify-between items-center font-mono">
                      <span className="text-slate-800 font-sans">{line.item?.name}</span>
                      <span className="font-bold text-emerald-700 font-mono">
                        {line.defaultQty} {line.item?.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Equipment Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Add New Equipment Item</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">SKU Code *</label>
                <Input name="sku" placeholder="e.g. SPAN-HEAVY-01" required className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Item Name *</label>
                <Input name="name" placeholder="e.g. Heavy Duty Telescopic Spans" required className="h-8 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Unit</label>
                <select name="unit" className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                  <option value="Nos">Nos</option>
                  <option value="Sets">Sets</option>
                  <option value="Sq.Ft">Sq.Ft</option>
                  <option value="Meters">Meters</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tracking Mode</label>
                <select name="trackingMode" className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                  <option value="BULK">BULK</option>
                  <option value="SERIALIZED">SERIALIZED</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Opening Stock</label>
                <Input name="openingQty" type="number" defaultValue="0" min="0" className="h-8 text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Daily Rate (₹)</label>
                <Input name="dailyRate" type="number" step="0.01" defaultValue="0" min="0" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Weekly Rate (₹)</label>
                <Input name="weeklyRate" type="number" step="0.01" defaultValue="0" min="0" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Monthly Rate (₹)</label>
                <Input name="monthlyRate" type="number" step="0.01" defaultValue="0" min="0" className="h-8 text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Min Days</label>
                <Input name="minRentalDays" type="number" defaultValue="15" min="1" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Replace Cost (₹)</label>
                <Input name="replacementCost" type="number" step="0.01" defaultValue="0" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Repair Fee (₹)</label>
                <Input name="defaultRepairFee" type="number" step="0.01" defaultValue="0" className="h-8 text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tax Group *</label>
                <select name="taxGroupId" required className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                  {taxGroups.map((tg) => (
                    <option key={tg.id} value={tg.id}>
                      {tg.name} ({tg.defaultGstRate}%)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Low Stock Alert Level</label>
                <Input name="lowStockThreshold" type="number" defaultValue="10" min="0" className="h-8 text-xs font-mono" />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">
                Save & Post Opening
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Equipment Modal */}
      {editItem && (
        <Dialog open={!!editItem} onOpenChange={() => setEditItem(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">
                Edit Equipment: {editItem.name} ({editItem.sku})
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <input type="hidden" name="id" value={editItem.id} />
              <input type="hidden" name="sku" value={editItem.sku} />

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Equipment Name *</label>
                <Input name="name" defaultValue={editItem.name} required className="h-8 text-xs" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Daily Rate (₹)</label>
                  <Input name="dailyRate" type="number" step="0.01" defaultValue={parseFloat(editItem.dailyRate.toString())} className="h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Weekly Rate (₹)</label>
                  <Input name="weeklyRate" type="number" step="0.01" defaultValue={parseFloat(editItem.weeklyRate.toString())} className="h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Monthly Rate (₹)</label>
                  <Input name="monthlyRate" type="number" step="0.01" defaultValue={parseFloat(editItem.monthlyRate.toString())} className="h-8 text-xs font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Min Days</label>
                  <Input name="minRentalDays" type="number" defaultValue={editItem.minRentalDays} min="1" className="h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Replace Cost (₹)</label>
                  <Input name="replacementCost" type="number" step="0.01" defaultValue={parseFloat(editItem.replacementCost.toString())} className="h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Repair Fee (₹)</label>
                  <Input name="defaultRepairFee" type="number" step="0.01" defaultValue={parseFloat(editItem.defaultRepairFee.toString())} className="h-8 text-xs font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tax Group</label>
                  <select name="taxGroupId" defaultValue={editItem.taxGroupId} className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                    {taxGroups.map((tg) => (
                      <option key={tg.id} value={tg.id}>{tg.name} ({tg.defaultGstRate}%)</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Low Stock Level</label>
                  <Input name="lowStockThreshold" type="number" defaultValue={editItem.lowStockThreshold} className="h-8 text-xs font-mono" />
                </div>
              </div>

              {/* Stock adjustment section */}
              <div className="rounded-md border border-amber-200 bg-amber-50/60 p-3 space-y-2">
                <p className="font-semibold text-amber-900">Manual Stock Count Adjustment (Optional)</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-amber-800 block">Stock Delta (+/-)</label>
                    <Input name="stockAdjustmentDelta" type="number" placeholder="e.g. +5 or -2" className="h-7 text-xs bg-white font-mono" />
                  </div>
                  <div>
                    <label className="text-[10px] text-amber-800 block">Adjustment Reason</label>
                    <Input name="stockAdjustmentReason" placeholder="e.g. Found extra in yard" className="h-7 text-xs bg-white" />
                  </div>
                </div>
                <p className="text-[10px] text-amber-700">Will record an AUDIT_ADJUST entry in StockLedger & AuditLog.</p>
              </div>

              <DialogFooter className="pt-3 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditItem(null)}>Cancel</Button>
                <Button type="submit" size="sm" className="bg-blue-600 text-white hover:bg-blue-700 font-semibold">Update Equipment</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete / Archive Confirmation Dialog */}
      {deleteConfirmItem && (
        <Dialog open={!!deleteConfirmItem} onOpenChange={() => setDeleteConfirmItem(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-2 text-rose-600 font-bold">
                <ShieldAlert className="h-5 w-5" />
                <DialogTitle>Delete or Archive Guard</DialogTitle>
              </div>
            </DialogHeader>
            <div className="text-xs text-slate-600 space-y-2">
              <p>Are you sure you want to remove <strong>"{deleteConfirmItem.name}"</strong>?</p>
              {deleteConfirmItem.outOnRent > 0 && (
                <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                  ⚠️ Action Blocked: {deleteConfirmItem.outOnRent} units are currently on hire at active customer sites!
                </div>
              )}
              {deleteConfirmItem.underRepair > 0 && (
                <div className="p-2 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                  ⚠️ Action Blocked: {deleteConfirmItem.underRepair} units are currently in repair!
                </div>
              )}
              <p className="text-slate-500">
                If the item has historical bills or challans, it will be safely soft-archived to preserve financial records.
              </p>
            </div>
            <DialogFooter className="pt-3">
              <Button variant="outline" size="sm" onClick={() => setDeleteConfirmItem(null)}>Cancel</Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={deleteConfirmItem.outOnRent > 0 || deleteConfirmItem.underRepair > 0}
                onClick={() => handleDelete(deleteConfirmItem.id)}
              >
                Proceed Delete / Archive
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {/* Add Kit Modal */}
      <Dialog open={addKitModalOpen} onOpenChange={setAddKitModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-600" />
              Create Equipment Kit Bundle Template
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateKitSubmit} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Bundle / Kit Name *</label>
              <Input
                value={kitName}
                onChange={(e) => setKitName(e.target.value)}
                placeholder="e.g. 1000 Sq.Ft Slab Centering Kit"
                required
                className="h-8 text-xs font-medium"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Description (Optional)</label>
              <Input
                value={kitDescription}
                onChange={(e) => setKitDescription(e.target.value)}
                placeholder="e.g. Includes sheets, spans, jackies and accessories for 1000 sq ft casting"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                  Bundled Equipment Items
                </span>
                <Button type="button" variant="outline" size="sm" onClick={handleAddKitLine} className="h-7 text-xs">
                  <Plus className="h-3 w-3 mr-1" /> Add Item Line
                </Button>
              </div>

              <div className="rounded-md border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Equipment Item</th>
                      <th className="py-2 px-3 w-32 text-right">Default Qty</th>
                      <th className="py-2 px-2 w-12 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {kitLines.map((line, idx) => (
                      <tr key={idx} className="h-10">
                        <td className="p-1 px-3">
                          <select
                            value={line.itemId}
                            onChange={(e) => handleKitLineChange(idx, 'itemId', e.target.value)}
                            className="w-full h-8 rounded border border-input bg-background px-2 text-xs"
                          >
                            {initialItems.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name} ({item.sku}) - {item.unit}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-1 px-3">
                          <Input
                            type="number"
                            min="1"
                            value={line.defaultQty}
                            onChange={(e) => handleKitLineChange(idx, 'defaultQty', parseInt(e.target.value, 10) || 1)}
                            className="h-8 text-xs font-mono font-bold text-right"
                          />
                        </td>
                        <td className="p-1 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveKitLine(idx)}
                            disabled={kitLines.length === 1}
                            className="text-slate-400 hover:text-rose-600 disabled:opacity-30 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddKitModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-blue-600 text-white hover:bg-blue-700 font-semibold">
                Save Kit Bundle Template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}


