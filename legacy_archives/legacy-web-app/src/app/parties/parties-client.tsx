'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Users, Plus, Search, MapPin, Phone, Building, ShieldCheck, Trash2, Edit3, ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { formatCurrency } from '@/lib/utils';
import { createPartyAction, updatePartyAction, addPartySiteAction, deleteOrArchivePartyAction, recordCautionDepositAction } from '@/actions/parties';
import { formatDate } from '@/lib/utils';

interface PartiesClientProps {
  parties: any[];
}

export function PartiesClient({ parties = [] }: PartiesClientProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const [addPartyOpen, setAddPartyOpen] = React.useState(false);
  const [selectedParty, setSelectedParty] = React.useState<any | null>(null);
  const [addSiteOpen, setAddSiteOpen] = React.useState(false);
  const [editParty, setEditParty] = React.useState<any | null>(null);
  const [depositModalOpen, setDepositModalOpen] = React.useState(false);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    return (parties || []).filter(
      (p) =>
        p?.name?.toLowerCase().includes(search.toLowerCase()) ||
        (p?.contactPerson && p.contactPerson.toLowerCase().includes(search.toLowerCase())) ||
        (p.gstin && p.gstin.toLowerCase().includes(search.toLowerCase()))
    );
  }, [parties, search]);

  const handleCreateParty = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);
    const res = await createPartyAction(formData);
    if (res.success) {
      setFeedbackMsg(`Successfully added contractor "${res.party?.name}"!`);
      setAddPartyOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to create contractor');
    }
  };

  const handleUpdateParty = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);
    const res = await updatePartyAction(formData);
    if (res.success) {
      setFeedbackMsg(`Contractor profile "${res.party?.name}" updated!`);
      setEditParty(null);
      if (selectedParty && selectedParty.id === res.party?.id) {
        setSelectedParty({ ...selectedParty, ...res.party });
      }
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to update contractor');
    }
  };

  const handleRecordDeposit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedParty) return;
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);
    const depositAmt = Number(formData.get('amount'));
    const res = await recordCautionDepositAction({
      partyId: selectedParty.id,
      amount: depositAmt,
      paymentMode: formData.get('paymentMode') as any,
      notes: formData.get('notes') as string,
    });
    if (res.success) {
      setFeedbackMsg(`Security Caution Deposit of ₹${depositAmt.toLocaleString('en-IN')} recorded!`);
      setDepositModalOpen(false);
      setSelectedParty({
        ...selectedParty,
        cautionDepositBalance: Number(selectedParty.cautionDepositBalance) + depositAmt,
      });
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to record deposit');
    }
  };

  const handleAddSite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedParty) return;
    const formData = new FormData(e.currentTarget);
    const res = await addPartySiteAction({
      partyId: selectedParty.id,
      siteName: formData.get('siteName') as string,
      address: formData.get('address') as string,
      stateCode: formData.get('stateCode') as string || '33',
      siteEngineerName: formData.get('siteEngineerName') as string,
      siteEngineerPhone: formData.get('siteEngineerPhone') as string,
    });
    if (res.success) {
      setFeedbackMsg(`Added new site "${res.site?.siteName}"!`);
      setAddSiteOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to add site');
    }
  };

  const handleDeleteParty = async (id: string) => {
    const res = await deleteOrArchivePartyAction(id);
    if (res.success) {
      setFeedbackMsg('Contractor safely archived.');
      setSelectedParty(null);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Cannot delete contractor');
    }
  };

  return (
    <div className="space-y-5">
      {/* Messages */}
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
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Contractors, Multi-Site Holdings & Deposits</h2>
          <p className="text-xs text-slate-500">Manage client accounts, construction project sites, caution deposits & credit limits</p>
        </div>

        <Button onClick={() => setAddPartyOpen(true)} className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold">
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          + Add Contractor
        </Button>
      </div>

      {/* Contractor Cards / Table */}
      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              placeholder="Search by contractor name, person, GSTIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs bg-slate-50 border-slate-200"
            />
          </div>
          <span className="text-xs text-slate-500 font-mono">Total {filtered.length} Contractors</span>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Contractor Name</th>
                  <th className="py-2.5 px-3">State / GSTIN</th>
                  <th className="py-2.5 px-3">Contact Person & Phone</th>
                  <th className="py-2.5 px-3 text-center">Active Sites</th>
                  <th className="py-2.5 px-3 text-right">Caution Deposit</th>
                  <th className="py-2.5 px-3 text-right">Credit Limit</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((party) => (
                  <tr key={party.id} className="hover:bg-slate-50/80 transition-colors h-12">
                    <td className="py-2 px-4">
                      <span className="font-semibold text-slate-900 block truncate max-w-[220px]">{party.name}</span>
                      <span className="text-[10px] text-slate-400 block truncate max-w-[220px]">{party.address}</span>
                    </td>

                    <td className="py-2 px-3 font-mono">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 font-bold">
                          {party.stateCode === '33' ? 'TN (33)' : `State ${party.stateCode}`}
                        </span>
                        <span className="text-[11px] text-slate-700">{party.gstin || 'Unregistered'}</span>
                      </div>
                    </td>

                    <td className="py-2 px-3">
                      <span className="font-medium text-slate-800 block">{party.contactPerson || '-'}</span>
                      <span className="font-mono text-[10px] text-slate-500">{party.phone}</span>
                    </td>

                    <td className="py-2 px-3 text-center">
                      <Badge variant="outline" className="font-mono text-[10px] px-2">
                        {party.sites.length} Sites
                      </Badge>
                    </td>

                    <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                      {formatCurrency(party.cautionDepositBalance)}
                    </td>

                    <td className="py-2 px-3 text-right font-mono text-slate-600">
                      {formatCurrency(party.creditLimit)}
                    </td>

                    <td className="py-2 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditParty(party)}
                          className="h-7 px-2 text-xs border-slate-300 text-slate-700 hover:text-blue-700 hover:border-blue-400"
                          title="Edit Contractor Profile"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedParty(party)}
                          className="h-7 text-xs border-slate-300 hover:border-emerald-500 hover:text-emerald-700 font-semibold"
                        >
                          Sites & Holdings →
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add Party Modal */}
      <Dialog open={addPartyOpen} onOpenChange={setAddPartyOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Add New Contractor / Client</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateParty} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Company / Contractor Name *</label>
              <Input name="name" placeholder="e.g. Kongu Construction Pvt Ltd" required className="h-8 text-xs" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contact Person</label>
                <Input name="contactPerson" placeholder="Engineer or Owner" className="h-8 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Phone Number *</label>
                <Input name="phone" placeholder="10-digit mobile" required className="h-8 text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">GSTIN (Optional)</label>
                <Input name="gstin" placeholder="15-digit GSTIN" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">State Code</label>
                <select name="stateCode" defaultValue="33" className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                  <option value="33">33 - Tamil Nadu</option>
                  <option value="32">32 - Kerala</option>
                  <option value="29">29 - Karnataka</option>
                  <option value="36">36 - Telangana</option>
                  <option value="37">37 - Andhra Pradesh</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Office / Billing Address *</label>
              <Input name="address" placeholder="Door No, Street, City" required className="h-8 text-xs" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Credit Limit (₹)</label>
                <Input name="creditLimit" type="number" step="1000" defaultValue="200000" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Caution Deposit (₹)</label>
                <Input name="cautionDepositBalance" type="number" step="1000" defaultValue="0" className="h-8 text-xs font-mono" />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddPartyOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">Save Contractor</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Slide-over Detail Drawer: Sites, Active Holdings, Caution Deposits */}
      {selectedParty && (
        <Sheet open={!!selectedParty} onOpenChange={() => setSelectedParty(null)}>
          <SheetContent className="sm:max-w-xl">
            <SheetHeader>
              <SheetTitle className="text-base font-bold text-slate-900">{selectedParty.name}</SheetTitle>
              <SheetDescription className="text-xs">
                GSTIN: {selectedParty.gstin || 'Unregistered'} | Caution Deposit: {formatCurrency(selectedParty.cautionDepositBalance)}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 text-xs py-2">
              {/* Caution Deposit & Financial Status */}
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-emerald-800 uppercase font-bold tracking-wider">Caution Deposit Held</span>
                    <p className="text-base font-bold font-mono text-emerald-900">
                      {formatCurrency(selectedParty.cautionDepositBalance)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      onClick={() => setDepositModalOpen(true)}
                      className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Record Deposit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditParty(selectedParty)}
                      className="h-7 text-xs border-slate-300"
                    >
                      <Edit3 className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </div>
                </div>
                <div className="flex justify-between items-center text-[11px] pt-1 border-t border-emerald-200/60 font-mono text-slate-600">
                  <span>Credit Limit: {formatCurrency(selectedParty.creditLimit)}</span>
                  <span>Contact: {selectedParty.phone}</span>
                </div>
              </div>

              {/* Active Site Equipment Holdings */}
              <div>
                <h4 className="font-bold text-slate-800 uppercase tracking-wide text-[11px] mb-2 flex items-center justify-between">
                  <span>Active Equipment On Rent ({selectedParty.rentalBatches?.length || 0})</span>
                  <Badge variant="outline" className="font-mono text-[9px]">Live Yard Tracking</Badge>
                </h4>

                {(!selectedParty.rentalBatches || selectedParty.rentalBatches.length === 0) ? (
                  <div className="p-3 rounded-md border border-slate-200 bg-slate-50 text-center text-slate-400 text-xs">
                    No equipment currently on hire with this contractor.
                  </div>
                ) : (
                  <div className="rounded-md border border-slate-200 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <tr>
                          <th className="py-1.5 px-3">Equipment</th>
                          <th className="py-1.5 px-2 text-right">Qty Out</th>
                          <th className="py-1.5 px-2 text-right">Daily Rate</th>
                          <th className="py-1.5 px-3 text-right">Hired Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {selectedParty.rentalBatches.map((b: any) => (
                          <tr key={b.id} className="h-8">
                            <td className="py-1 px-3 font-sans font-medium text-slate-800 truncate max-w-[150px]">
                              {b.item?.name}
                            </td>
                            <td className="py-1 px-2 text-right font-bold text-blue-700">
                              {b.openQty ?? b.qtyRemaining} {b.item?.unit}
                            </td>
                            <td className="py-1 px-2 text-right text-slate-600">
                              {formatCurrency(b.agreedDailyRate ?? b.ratePerDay)}
                            </td>
                            <td className="py-1 px-3 text-right text-slate-500 text-[10px]">
                              {formatDate(b.startDate)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Sites Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wide text-[11px]">Construction Project Sites</h4>
                  <Button size="sm" variant="outline" onClick={() => setAddSiteOpen(true)} className="h-7 text-xs">
                    <Plus className="h-3 w-3 mr-1" /> Add Project Site
                  </Button>
                </div>

                <div className="space-y-2">
                  {selectedParty.sites.map((s: any) => (
                    <div key={s.id} className="p-3 rounded-md border border-slate-200 bg-slate-50 flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{s.siteName}</span>
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-mono">
                            State {s.stateCode}
                          </Badge>
                        </div>
                        <p className="text-slate-500 text-[11px] mt-0.5">{s.address}</p>
                        {s.siteEngineerName && (
                          <p className="text-slate-600 font-mono text-[10px] mt-1">
                            Engr: {s.siteEngineerName} ({s.siteEngineerPhone || 'No phone'})
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Guardrail Danger Zone */}
              <div className="pt-4 border-t border-slate-200">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteParty(selectedParty.id)}
                  className="w-full text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  Safely Archive Contractor
                </Button>
                <p className="text-[10px] text-slate-400 text-center mt-1">
                  Guarded: Will block if active equipment batches or unpaid invoices exist.
                </p>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}

      {/* Add Site Modal */}
      {addSiteOpen && selectedParty && (
        <Dialog open={addSiteOpen} onOpenChange={setAddSiteOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">
                Add Construction Site for {selectedParty.name}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleAddSite} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Site / Project Name *</label>
                <Input name="siteName" placeholder="e.g. Sathy Main Road Commercial Complex" required className="h-8 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Site Address *</label>
                <Input name="address" placeholder="Site location & landmark" required className="h-8 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Site Engineer Name</label>
                  <Input name="siteEngineerName" placeholder="Er. Name" className="h-8 text-xs" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Engineer Mobile</label>
                  <Input name="siteEngineerPhone" placeholder="Mobile #" className="h-8 text-xs font-mono" />
                </div>
              </div>

              <DialogFooter className="pt-3">
                <Button type="button" variant="outline" size="sm" onClick={() => setAddSiteOpen(false)}>Cancel</Button>
                <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">Save Project Site</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Contractor Modal */}
      {editParty && (
        <Dialog open={!!editParty} onOpenChange={() => setEditParty(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">
                Edit Contractor Profile
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleUpdateParty} className="space-y-3 text-xs">
              <input type="hidden" name="id" value={editParty.id} />

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Company / Contractor Name *</label>
                <Input name="name" defaultValue={editParty.name} required className="h-8 text-xs font-semibold" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contact Person</label>
                  <Input name="contactPerson" defaultValue={editParty.contactPerson || ''} className="h-8 text-xs" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phone Number *</label>
                  <Input name="phone" defaultValue={editParty.phone} required className="h-8 text-xs font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">GSTIN</label>
                  <Input name="gstin" defaultValue={editParty.gstin || ''} className="h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">State Code</label>
                  <select name="stateCode" defaultValue={editParty.stateCode} className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                    <option value="33">33 - Tamil Nadu</option>
                    <option value="32">32 - Kerala</option>
                    <option value="29">29 - Karnataka</option>
                    <option value="36">36 - Telangana</option>
                    <option value="37">37 - Andhra Pradesh</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Billing Address *</label>
                <Input name="address" defaultValue={editParty.address} required className="h-8 text-xs" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Credit Limit (₹)</label>
                  <Input name="creditLimit" type="number" step="1000" defaultValue={editParty.creditLimit} className="h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Caution Deposit Balance (₹)</label>
                  <Input name="cautionDepositBalance" type="number" step="1000" defaultValue={editParty.cautionDepositBalance} className="h-8 text-xs font-mono" />
                </div>
              </div>

              <DialogFooter className="pt-3 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditParty(null)}>Cancel</Button>
                <Button type="submit" size="sm" className="bg-blue-600 text-white hover:bg-blue-700 font-semibold">Update Profile</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Record Caution Deposit Modal */}
      {depositModalOpen && selectedParty && (
        <Dialog open={depositModalOpen} onOpenChange={setDepositModalOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">
                Record Caution Deposit
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleRecordDeposit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Deposit Amount (₹) *</label>
                <Input name="amount" type="number" step="500" min="100" placeholder="e.g. 25000" required className="h-8 text-xs font-mono font-bold" />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Mode *</label>
                <select name="paymentMode" defaultValue="UPI" className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-medium">
                  <option value="UPI">UPI / QR Code</option>
                  <option value="BANK_TRANSFER">Bank NEFT / RTGS / IMPS</option>
                  <option value="CASH">Cash in Hand</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Notes / Reference</label>
                <Input name="notes" placeholder="e.g. UTR / Cheque Ref / Project deposit" className="h-8 text-xs" />
              </div>

              <DialogFooter className="pt-3">
                <Button type="button" variant="outline" size="sm" onClick={() => setDepositModalOpen(false)}>Cancel</Button>
                <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">Confirm Receipt</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

