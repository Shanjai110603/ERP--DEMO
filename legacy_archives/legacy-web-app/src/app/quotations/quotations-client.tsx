'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Plus,
  Search,
  ArrowRight,
  CheckCircle2,
  Trash2,
  Printer,
  Share2,
  X,
  Edit,
  Receipt,
  FileCheck,
  Building2,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate, formatCurrency } from '@/lib/utils';
import { UpiQrCode } from '@/components/ui/upi-qr-code';
import { createQuotationAction, updateQuotationAction, confirmQuotationToInvoiceAction } from '@/actions/quotations';

interface QuotationsClientProps {
  quotations: any[];
  parties: any[];
  equipment: any[];
  company?: any;
}

export function QuotationsClient({
  quotations = [],
  parties = [],
  equipment = [],
  company = {},
}: QuotationsClientProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [printQuotation, setPrintQuotation] = React.useState<any | null>(null);
  const [printLayout, setPrintLayout] = React.useState<'A4' | 'THERMAL'>('A4');
  const [selectedPartyId, setSelectedPartyId] = React.useState(parties?.[0]?.id || '');

  // Edit Quotation State
  const [editingQuotation, setEditingQuotation] = React.useState<any | null>(null);
  const [editPartyId, setEditPartyId] = React.useState('');
  const [editQuoteLines, setEditQuoteLines] = React.useState<
    { itemId: string; qty: number; agreedDailyRate: number; agreedMonthlyRate: number; minRentalDays: number }[]
  >([]);

  // Confirmation to Invoice State
  const [confirmingQuotation, setConfirmingQuotation] = React.useState<any | null>(null);
  const [confirmInvoiceLoading, setConfirmInvoiceLoading] = React.useState(false);

  const [quoteLines, setQuoteLines] = React.useState<
    { itemId: string; qty: number; agreedDailyRate: number; agreedMonthlyRate: number; minRentalDays: number }[]
  >([
    {
      itemId: equipment[0]?.id || '',
      qty: 100,
      agreedDailyRate: equipment[0]?.dailyRate || 3.5,
      agreedMonthlyRate: equipment[0]?.monthlyRate || 75.0,
      minRentalDays: 15,
    },
  ]);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    return quotations.filter(
      (q) =>
        q.quoteNumber.toLowerCase().includes(search.toLowerCase()) ||
        q.party?.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [quotations, search]);

  const handleConvertToChallan = (quote: any) => {
    router.push(`/challans?action=new-outward&quoteId=${quote.id}`);
  };

  const handleEditClick = (quote: any) => {
    setEditingQuotation(quote);
    setEditPartyId(quote.partyId);
    setEditQuoteLines(
      quote.lines.map((l: any) => ({
        itemId: l.itemId,
        qty: l.qty,
        agreedDailyRate: parseFloat(l.agreedDailyRate.toString()) || 0,
        agreedMonthlyRate: parseFloat(l.agreedMonthlyRate.toString()) || 0,
        minRentalDays: l.minRentalDays || 15,
      }))
    );
  };

  const handleAddLine = () => {
    const eq = equipment[0];
    setQuoteLines([
      ...quoteLines,
      {
        itemId: eq?.id || '',
        qty: 50,
        agreedDailyRate: eq?.dailyRate || 2.5,
        agreedMonthlyRate: eq?.monthlyRate || 55.0,
        minRentalDays: eq?.minRentalDays || 15,
      },
    ]);
  };

  const handleAddEditLine = () => {
    const eq = equipment[0];
    setEditQuoteLines([
      ...editQuoteLines,
      {
        itemId: eq?.id || '',
        qty: 50,
        agreedDailyRate: eq?.dailyRate || 2.5,
        agreedMonthlyRate: eq?.monthlyRate || 55.0,
        minRentalDays: eq?.minRentalDays || 15,
      },
    ]);
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);

    const validLines = quoteLines.filter((l) => l.itemId && l.qty > 0);
    if (validLines.length === 0) {
      setFeedbackError('Please add at least one valid equipment item with quantity > 0');
      return;
    }

    const res = await createQuotationAction({
      partyId: selectedPartyId,
      date: formData.get('date') as string,
      validUntil: (formData.get('validUntil') as string) || null,
      transportFee: Number(formData.get('transportFee') || 0),
      cautionDeposit: Number(formData.get('cautionDeposit') || 0),
      notes: (formData.get('notes') as string) || null,
      lines: validLines,
    });

    if (res.success) {
      setFeedbackMsg(`Rate Quotation ${res.quotation?.quoteNumber} created successfully!`);
      setCreateModalOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to create quotation');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingQuotation) return;
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);

    const validLines = editQuoteLines.filter((l) => l.itemId && l.qty > 0);
    if (validLines.length === 0) {
      setFeedbackError('Please add at least one valid equipment item with quantity > 0');
      return;
    }

    const res = await updateQuotationAction({
      id: editingQuotation.id,
      partyId: editPartyId,
      date: formData.get('date') as string,
      validUntil: (formData.get('validUntil') as string) || null,
      transportFee: Number(formData.get('transportFee') || 0),
      cautionDeposit: Number(formData.get('cautionDeposit') || 0),
      status: (formData.get('status') as string) || editingQuotation.status,
      notes: (formData.get('notes') as string) || null,
      lines: validLines,
    });

    if (res.success) {
      setFeedbackMsg(`Rate Quotation ${editingQuotation.quoteNumber} updated successfully!`);
      setEditingQuotation(null);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to update quotation');
    }
  };

  const handleConfirmInvoiceSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!confirmingQuotation) return;
    setFeedbackMsg(null);
    setFeedbackError(null);
    setConfirmInvoiceLoading(true);

    const formData = new FormData(e.currentTarget);
    const res = await confirmQuotationToInvoiceAction({
      quotationId: confirmingQuotation.id,
      billingFrom: (formData.get('billingFrom') as string) || undefined,
      billingTo: (formData.get('billingTo') as string) || undefined,
      taxMode: (formData.get('taxMode') as any) || 'EXCLUSIVE',
    });

    setConfirmInvoiceLoading(false);
    if (res.success) {
      setFeedbackMsg(
        `Quotation ${confirmingQuotation.quoteNumber} successfully confirmed and converted into Tax Invoice ${res.invoice?.invoiceNo}!`
      );
      setConfirmingQuotation(null);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to confirm quotation to invoice.');
    }
  };

  const getWhatsAppShareUrl = (quote: any) => {
    const linesSummary = quote.lines
      .map(
        (l: any) =>
          `• ${l.item?.name}: ${l.qty} ${l.item?.unit} @ ₹${l.agreedDailyRate}/day (₹${l.agreedMonthlyRate}/mo, min ${l.minRentalDays}d)`
      )
      .join('%0A');

    const text = `*${company.companyName || 'ERP Demo Model'}*%0A*RATE QUOTATION / HIRE AGREEMENT*%0A*Quote No:* ${quote.quoteNumber}%0A*Date:* ${formatDate(quote.date)}%0A*To:* ${quote.party?.name}%0A%0A*Quoted Equipment Rates:*%0A${linesSummary}%0A%0A*Caution Deposit:* ₹${quote.cautionDeposit}%0A*Transport Fee:* ₹${quote.transportFee}%0A%0A_Valid for 15 days. Contact: ${company.phone || '9443012345'}_`;
    const cleanPhone = quote.party?.phone ? quote.party.phone.replace(/[^0-9]/g, '') : '';
    return cleanPhone ? `https://wa.me/91${cleanPhone}?text=${text}` : `https://wa.me/?text=${text}`;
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

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Rate Quotations & Hire Agreements</h2>
          <p className="text-xs text-slate-500">Agreed equipment rental rates, minimum days, print previews and 1-click DC conversion</p>
        </div>

        <Button onClick={() => setCreateModalOpen(true)} className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold shadow-xs">
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          + New Quotation
        </Button>
      </div>

      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              placeholder="Search quotation # or contractor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs bg-slate-50 border-slate-200"
            />
          </div>
          <span className="text-xs text-slate-500 font-mono">{filtered.length} Quotations</span>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Quote Number</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-4">Contractor</th>
                  <th className="py-2.5 px-3">Items Quoted</th>
                  <th className="py-2.5 px-3 text-right">Caution Deposit</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-400">
                      No quotations recorded. Click "+ New Quotation" to lock rates.
                    </td>
                  </tr>
                ) : (
                  filtered.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50/80 transition-colors h-12">
                      <td className="py-2 px-4 font-mono font-bold text-slate-900">{q.quoteNumber}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{formatDate(q.date)}</td>
                      <td className="py-2 px-4 font-semibold text-slate-800">{q.party?.name}</td>
                      <td className="py-2 px-3 text-slate-600">{q.lines.length} equipment items</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-emerald-700">
                        {formatCurrency(q.cautionDeposit)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Badge variant="success" className="text-[10px] py-0 px-2 font-mono">
                          {q.status}
                        </Badge>
                      </td>
                      <td className="py-2 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(q)}
                            className="h-7 px-2 text-[10px] border-slate-300 text-blue-700 hover:bg-blue-50"
                            title="Edit Quotation & Rates"
                          >
                            <Edit className="h-3 w-3 mr-1" /> Edit
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              window.open(`/print/quotation/${q.id}`, '_blank');
                            }}
                            className="h-7 px-2 text-[10px] border-slate-300 text-slate-800 hover:bg-slate-50 font-semibold"
                            title="Open Full Print Window"
                          >
                            <ExternalLink className="h-3 w-3 mr-1 text-slate-600" /> Print
                          </Button>

                          <a
                            href={getWhatsAppShareUrl(q)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center h-7 px-2 text-[10px] rounded-md font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            title="WhatsApp Share"
                          >
                            <Share2 className="h-3 w-3 mr-1" /> WA
                          </a>

                          {q.status === 'CONVERTED' ? (
                            <span className="inline-flex items-center h-7 px-2.5 text-[11px] font-semibold rounded-md bg-emerald-50 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" /> Invoiced
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => setConfirmingQuotation(q)}
                              className="h-7 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs"
                              title="Confirm Quotation into Tax Invoice"
                            >
                              <Receipt className="h-3 w-3 mr-1" /> Confirm to Invoice →
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleConvertToChallan(q)}
                            className="h-7 text-xs border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-semibold"
                          >
                            Convert to DC →
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* New Quotation Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-600" />
              Create Equipment Rate Quotation & Hire Agreement
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contractor *</label>
                <select
                  value={selectedPartyId}
                  onChange={(e) => setSelectedPartyId(e.target.value)}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Quotation Date *</label>
                <Input name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} required className="h-8 text-xs font-mono" />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Valid Until</label>
                <Input name="validUntil" type="date" className="h-8 text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Estimated Transport Fee (₹)</label>
                <Input name="transportFee" type="number" step="0.01" defaultValue="0" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Required Caution Deposit (₹)</label>
                <Input name="cautionDeposit" type="number" step="1000" defaultValue="50000" className="h-8 text-xs font-mono font-bold" />
              </div>
            </div>

            {/* Quoted Equipment Items Grid */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                  Quoted Equipment Items & Rates
                </span>
                <Button type="button" variant="outline" size="sm" onClick={handleAddLine} className="h-7 text-xs">
                  <Plus className="h-3 w-3 mr-1" /> Add Equipment Line
                </Button>
              </div>

              <div className="rounded-md border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Equipment Item</th>
                      <th className="py-2 px-2 w-20 text-center">Qty</th>
                      <th className="py-2 px-2 w-24 text-right">Daily Rate (₹)</th>
                      <th className="py-2 px-2 w-24 text-right">Monthly (₹)</th>
                      <th className="py-2 px-2 w-20 text-center">Min Days</th>
                      <th className="py-2 px-1 w-10 text-center">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {quoteLines.map((line, idx) => (
                      <tr key={idx} className="h-10">
                        <td className="p-1 px-2">
                          <select
                            value={line.itemId}
                            onChange={(e) => {
                              const newLines = [...quoteLines];
                              const eq = equipment.find((item) => item.id === e.target.value);
                              newLines[idx]!.itemId = e.target.value;
                              if (eq) {
                                newLines[idx]!.agreedDailyRate = eq.dailyRate;
                                newLines[idx]!.agreedMonthlyRate = eq.monthlyRate;
                                newLines[idx]!.minRentalDays = eq.minRentalDays || 1;
                              }
                              setQuoteLines(newLines);
                            }}
                            className="w-full h-8 rounded border border-input bg-background px-2 text-xs"
                          >
                            {equipment.map((eq) => (
                              <option key={eq.id} value={eq.id}>
                                {eq.name} ({eq.sku})
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="p-1 px-1">
                          <Input
                            type="number"
                            min="1"
                            value={line.qty}
                            onChange={(e) => {
                              const newLines = [...quoteLines];
                              newLines[idx]!.qty = parseInt(e.target.value, 10) || 0;
                              setQuoteLines(newLines);
                            }}
                            className="h-8 text-xs font-mono font-bold text-center"
                          />
                        </td>

                        <td className="p-1 px-1">
                          <Input
                            type="number"
                            step="0.01"
                            value={line.agreedDailyRate}
                            onChange={(e) => {
                              const newLines = [...quoteLines];
                              newLines[idx]!.agreedDailyRate = parseFloat(e.target.value) || 0;
                              setQuoteLines(newLines);
                            }}
                            className="h-8 text-xs font-mono text-right font-medium"
                          />
                        </td>

                        <td className="p-1 px-1">
                          <Input
                            type="number"
                            step="0.01"
                            value={line.agreedMonthlyRate}
                            onChange={(e) => {
                              const newLines = [...quoteLines];
                              newLines[idx]!.agreedMonthlyRate = parseFloat(e.target.value) || 0;
                              setQuoteLines(newLines);
                            }}
                            className="h-8 text-xs font-mono text-right font-medium"
                          />
                        </td>

                        <td className="p-1 px-1">
                          <Input
                            type="number"
                            min="1"
                            value={line.minRentalDays}
                            onChange={(e) => {
                              const newLines = [...quoteLines];
                              newLines[idx]!.minRentalDays = parseInt(e.target.value, 10) || 1;
                              setQuoteLines(newLines);
                            }}
                            className="h-8 text-xs font-mono text-center"
                          />
                        </td>

                        <td className="p-1 text-center">
                          <button
                            type="button"
                            onClick={() => setQuoteLines(quoteLines.filter((_, i) => i !== idx))}
                            disabled={quoteLines.length === 1}
                            className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded hover:bg-slate-100"
                            title="Remove row"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Terms / Notes</label>
              <Input name="notes" placeholder="e.g. Loading and unloading extra, minimum billing period applies" className="h-8 text-xs" />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">
                Save Rate Agreement
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Quotation Modal */}
      {editingQuotation && (
        <Dialog open={!!editingQuotation} onOpenChange={() => setEditingQuotation(null)}>
          <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit className="h-5 w-5 text-blue-600" />
                Edit Rate Quotation & Hire Agreement ({editingQuotation.quoteNumber})
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">Contractor *</label>
                  <select
                    value={editPartyId}
                    onChange={(e) => setEditPartyId(e.target.value)}
                    required
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                  >
                    {parties.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Quotation Date *</label>
                  <Input
                    name="date"
                    type="date"
                    defaultValue={new Date(editingQuotation.date).toISOString().split('T')[0]}
                    required
                    className="h-8 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Status</label>
                  <select
                    name="status"
                    defaultValue={editingQuotation.status}
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="CONVERTED">CONVERTED</option>
                    <option value="EXPIRED">EXPIRED</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Valid Until</label>
                  <Input
                    name="validUntil"
                    type="date"
                    defaultValue={editingQuotation.validUntil ? new Date(editingQuotation.validUntil).toISOString().split('T')[0] : ''}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Estimated Transport Fee (₹)</label>
                  <Input
                    name="transportFee"
                    type="number"
                    step="0.01"
                    defaultValue={parseFloat(editingQuotation.transportFee?.toString() || '0')}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Required Caution Deposit (₹)</label>
                  <Input
                    name="cautionDeposit"
                    type="number"
                    step="1000"
                    defaultValue={parseFloat(editingQuotation.cautionDeposit?.toString() || '0')}
                    className="h-8 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              {/* Quoted Equipment Items Grid */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                    Quoted Equipment Items & Rates ({editQuoteLines.length} items)
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddEditLine} className="h-7 text-xs">
                    <Plus className="h-3 w-3 mr-1" /> Add Equipment Line
                  </Button>
                </div>

                <div className="rounded-md border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <tr>
                        <th className="py-2 px-3">Equipment Item</th>
                        <th className="py-2 px-2 w-20 text-center">Qty</th>
                        <th className="py-2 px-2 w-24 text-right">Daily Rate (₹)</th>
                        <th className="py-2 px-2 w-24 text-right">Monthly (₹)</th>
                        <th className="py-2 px-2 w-20 text-center">Min Days</th>
                        <th className="py-2 px-1 w-10 text-center">Del</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {editQuoteLines.map((line, idx) => (
                        <tr key={idx} className="h-10">
                          <td className="p-1 px-2">
                            <select
                              value={line.itemId}
                              onChange={(e) => {
                                const newLines = [...editQuoteLines];
                                const eq = equipment.find((item) => item.id === e.target.value);
                                newLines[idx]!.itemId = e.target.value;
                                if (eq) {
                                  newLines[idx]!.agreedDailyRate = eq.dailyRate;
                                  newLines[idx]!.agreedMonthlyRate = eq.monthlyRate;
                                  newLines[idx]!.minRentalDays = eq.minRentalDays || 1;
                                }
                                setEditQuoteLines(newLines);
                              }}
                              className="w-full h-8 rounded border border-input bg-background px-1 text-xs"
                            >
                              {equipment.map((eq) => (
                                <option key={eq.id} value={eq.id}>
                                  {eq.name} ({eq.sku})
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              min="1"
                              value={line.qty}
                              onChange={(e) => {
                                const newLines = [...editQuoteLines];
                                newLines[idx]!.qty = parseInt(e.target.value, 10) || 0;
                                setEditQuoteLines(newLines);
                              }}
                              className="h-8 text-xs font-mono font-bold text-center"
                            />
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              step="0.01"
                              value={line.agreedDailyRate}
                              onChange={(e) => {
                                const newLines = [...editQuoteLines];
                                newLines[idx]!.agreedDailyRate = parseFloat(e.target.value) || 0;
                                setEditQuoteLines(newLines);
                              }}
                              className="h-8 text-xs font-mono text-right font-medium"
                            />
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              step="0.01"
                              value={line.agreedMonthlyRate}
                              onChange={(e) => {
                                const newLines = [...editQuoteLines];
                                newLines[idx]!.agreedMonthlyRate = parseFloat(e.target.value) || 0;
                                setEditQuoteLines(newLines);
                              }}
                              className="h-8 text-xs font-mono text-right font-medium"
                            />
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              min="1"
                              value={line.minRentalDays}
                              onChange={(e) => {
                                const newLines = [...editQuoteLines];
                                newLines[idx]!.minRentalDays = parseInt(e.target.value, 10) || 1;
                                setEditQuoteLines(newLines);
                              }}
                              className="h-8 text-xs font-mono text-center"
                            />
                          </td>

                          <td className="p-1 text-center">
                            <button
                              type="button"
                              onClick={() => setEditQuoteLines(editQuoteLines.filter((_, i) => i !== idx))}
                              disabled={editQuoteLines.length === 1}
                              className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded hover:bg-slate-100"
                              title="Remove row"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Terms / Notes</label>
                <Input
                  name="notes"
                  defaultValue={editingQuotation.notes || ''}
                  placeholder="e.g. Loading and unloading extra, minimum billing period applies"
                  className="h-8 text-xs"
                />
              </div>

              <DialogFooter className="pt-3 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingQuotation(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-blue-600 text-white hover:bg-blue-700 font-semibold">
                  Update Quotation
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Confirm Quotation to Invoice Modal */}
      {confirmingQuotation && (
        <Dialog open={!!confirmingQuotation} onOpenChange={() => setConfirmingQuotation(null)}>
          <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-indigo-600" />
                <div>
                  <DialogTitle className="text-base font-bold text-slate-900">
                    Confirm Quotation to Tax Invoice ({confirmingQuotation.quoteNumber})
                  </DialogTitle>
                  <p className="text-xs text-slate-500">
                    Convert agreed quotation terms into a formal, GST-compliant Tax Invoice and post to General Ledger
                  </p>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleConfirmInvoiceSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-md grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-indigo-800 font-bold uppercase tracking-wider block">Contractor / Customer</span>
                  <span className="font-bold text-slate-900 text-sm">{confirmingQuotation.party?.name}</span>
                  <span className="text-[11px] text-slate-600 font-mono block">
                    Phone: {confirmingQuotation.party?.phone || '-'} | GSTIN: {confirmingQuotation.party?.gstin || 'Unregistered'}
                  </span>
                </div>
                <div className="text-right font-mono">
                  <span className="text-[10px] text-indigo-800 font-bold uppercase tracking-wider block font-sans">Agreement Snapshot</span>
                  <span className="text-slate-700 font-semibold">Date: {formatDate(confirmingQuotation.date)}</span>
                  <span className="text-emerald-700 font-bold block">Caution Deposit: {formatCurrency(confirmingQuotation.cautionDeposit)}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Billing Period From *</label>
                  <Input
                    name="billingFrom"
                    type="date"
                    defaultValue={new Date(confirmingQuotation.date).toISOString().split('T')[0]}
                    required
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Billing Period To *</label>
                  <Input
                    name="billingTo"
                    type="date"
                    defaultValue={(() => {
                      const d = new Date(confirmingQuotation.date);
                      d.setDate(d.getDate() + 30);
                      return d.toISOString().split('T')[0];
                    })()}
                    required
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">GST Tax Mode</label>
                  <select
                    name="taxMode"
                    defaultValue="EXCLUSIVE"
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                  >
                    <option value="EXCLUSIVE">Exclusive (+18% GST)</option>
                    <option value="INCLUSIVE">Inclusive (Reverse Calc)</option>
                    <option value="EXEMPT">Exempt (0% GST)</option>
                  </select>
                </div>
              </div>

              {/* Itemized preview */}
              <div>
                <span className="font-bold text-slate-800 block mb-1.5 uppercase text-[11px] tracking-wide">
                  Quoted Line Items (Billed per Agreement Terms)
                </span>
                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Equipment Item</th>
                        <th className="py-2 px-2 text-center w-16">Qty</th>
                        <th className="py-2 px-2 text-center w-20">Days</th>
                        <th className="py-2 px-3 text-right w-24">Rate (₹)</th>
                        <th className="py-2 px-3 text-right w-28">Est. Taxable (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {confirmingQuotation.lines.map((l: any, i: number) => {
                        const days = l.minRentalDays || 15;
                        const rate = parseFloat(l.agreedDailyRate.toString()) || 0;
                        const taxable = l.qty * days * rate;
                        return (
                          <tr key={i} className="h-8">
                            <td className="py-1 px-3 font-sans font-medium text-slate-900">{l.item?.name}</td>
                            <td className="py-1 px-2 text-center">{l.qty}</td>
                            <td className="py-1 px-2 text-center">{days}d</td>
                            <td className="py-1 px-3 text-right">₹{rate.toFixed(2)}</td>
                            <td className="py-1 px-3 text-right font-bold text-slate-900">{formatCurrency(taxable)}</td>
                          </tr>
                        );
                      })}
                      {parseFloat(confirmingQuotation.transportFee?.toString() || '0') > 0 && (
                        <tr className="h-8 bg-amber-50/50">
                          <td className="py-1 px-3 font-sans font-medium text-amber-900">Transport & Mobilization (GTA 5%)</td>
                          <td className="py-1 px-2 text-center">1</td>
                          <td className="py-1 px-2 text-center">1d</td>
                          <td className="py-1 px-3 text-right">₹{parseFloat(confirmingQuotation.transportFee.toString()).toFixed(2)}</td>
                          <td className="py-1 px-3 text-right font-bold text-amber-900">
                            {formatCurrency(parseFloat(confirmingQuotation.transportFee.toString()))}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span className="font-sans">Estimated Subtotal (Before GST):</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(
                      confirmingQuotation.lines.reduce((acc: number, l: any) => {
                        return acc + l.qty * (l.minRentalDays || 15) * (parseFloat(l.agreedDailyRate.toString()) || 0);
                      }, 0) + (parseFloat(confirmingQuotation.transportFee?.toString() || '0'))
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span className="font-sans">Applicable Taxes:</span>
                  <span>CGST (9%) + SGST (9%) or IGST (18%)</span>
                </div>
              </div>

              <DialogFooter className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <Button type="button" variant="outline" size="sm" onClick={() => setConfirmingQuotation(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={confirmInvoiceLoading}
                  className="bg-indigo-600 text-white hover:bg-indigo-700 font-semibold shadow-xs gap-1.5"
                >
                  <Receipt className="h-4 w-4" />
                  {confirmInvoiceLoading ? 'Posting Invoice...' : 'Confirm & Post Tax Invoice'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Print Preview Modal (A4 & 80mm Thermal) */}
      {printQuotation && (
        <Dialog open={!!printQuotation} onOpenChange={() => setPrintQuotation(null)}>
          <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto bg-slate-100/90 p-4 sm:p-6">
            <DialogHeader className="no-print">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <DialogTitle className="text-base font-bold text-slate-900">
                  Rate Quotation Print Preview ({printLayout})
                </DialogTitle>
                <div className="flex items-center gap-2 mr-8">
                  <div className="flex rounded-md border border-slate-200 bg-white p-0.5 text-xs shadow-2xs">
                    <button
                      onClick={() => setPrintLayout('A4')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                        printLayout === 'A4' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      A4 Standard (210×297mm)
                    </button>
                    <button
                      onClick={() => setPrintLayout('THERMAL')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                        printLayout === 'THERMAL' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      80mm Thermal Slip
                    </button>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(`/print/quotation/${printQuotation.id}?layout=${printLayout}`, '_blank')}
                    className="text-xs font-semibold shadow-xs border-slate-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5 mr-1" /> Open Print Window
                  </Button>
                  <Button size="sm" onClick={() => window.print()} className="bg-slate-900 text-white hover:bg-black text-xs font-semibold shadow-xs">
                    <Printer className="h-3.5 w-3.5 mr-1.5" /> Print Now
                  </Button>
                </div>
              </div>
            </DialogHeader>

            {printLayout === 'THERMAL' ? (
              <div className="thermal-receipt-container w-[76mm] max-w-[76mm] mx-auto p-2.5 bg-white text-black font-mono text-[10px] leading-tight border border-slate-300 rounded shadow-xs my-2">
                <div className="text-center pb-2 border-b border-dashed border-black">
                  <h3 className="font-extrabold text-xs uppercase">{company.companyName || 'ERP Demo Model'}</h3>
                  <p className="text-[9px]">{company.address || 'Pollachi, Coimbatore (TN-33)'}</p>
                  <p className="text-[9px] font-bold">GSTIN: {company.gstin || '33AABCS1429B1Z5'}</p>
                  <p className="text-[9px]">PH: {company.phone || '9443012345'}</p>
                  <div className="inline-block mt-1 px-2 py-0.5 border border-black font-bold uppercase text-[9px]">
                    RATE QUOTATION
                  </div>
                </div>

                <div className="py-2 border-b border-dashed border-black text-[9px] space-y-0.5">
                  <div className="flex justify-between">
                    <span>QUOTE: <strong>{printQuotation.quoteNumber}</strong></span>
                    <span>{formatDate(printQuotation.date)}</span>
                  </div>
                  <div>
                    <span>TO: <strong>{printQuotation.party?.name}</strong></span>
                  </div>
                </div>

                <div className="py-2 border-b border-dashed border-black text-[9px]">
                  <div className="flex justify-between font-bold border-b border-black pb-1 mb-1">
                    <span>ITEM</span>
                    <span>DAILY / MO</span>
                  </div>
                  {printQuotation.lines.map((l: any, i: number) => (
                    <div key={i} className="py-0.5">
                      <div className="font-semibold truncate">{l.item?.name}</div>
                      <div className="flex justify-between text-slate-700 pl-1">
                        <span>{l.qty} {l.item?.unit} (min {l.minRentalDays}d)</span>
                        <span className="font-bold text-black">₹{l.agreedDailyRate}/d (₹{l.agreedMonthlyRate}/m)</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="py-2 border-b border-dashed border-black text-[9px] space-y-0.5">
                  <div className="flex justify-between">
                    <span>CAUTION DEPOSIT:</span>
                    <span className="font-bold">{formatCurrency(printQuotation.cautionDeposit)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>EST. TRANSPORT:</span>
                    <span>{formatCurrency(printQuotation.transportFee)}</span>
                  </div>
                </div>

                <div className="pt-2 text-center text-[8px] space-y-0.5">
                  <p>Valid for 15 days from date of issue.</p>
                  <p className="font-bold uppercase">{company.companyName || 'ERP Demo Model'}</p>
                </div>
              </div>
            ) : (
              /* A4 Rate Quotation: True 210mm x 297mm Standard */
              <div className="a4-print-document mx-auto p-8 sm:p-10 bg-white text-slate-900 shadow-lg border border-slate-200 text-xs flex flex-col justify-between my-2">
                <div className="space-y-4">
                  <div className="text-center pb-3 border-b-2 border-slate-800">
                    <h3 className="font-extrabold text-lg uppercase tracking-tight">{company.companyName || 'ERP Demo Model'}</h3>
                    <p className="text-[11px] text-slate-600">{company.address}, {company.city} - {company.stateCode}</p>
                    <p className="text-[11px] font-mono font-semibold">
                      GSTIN: {company.gstin} | PH: {company.phone}
                    </p>
                    <div className="inline-block mt-2 px-4 py-1 bg-slate-100 border border-slate-400 rounded font-black uppercase tracking-wider text-xs">
                      EQUIPMENT HIRE RATE QUOTATION
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-[11px]">
                    <div>
                      <p><span className="font-semibold">Quotation No:</span> <strong className="font-mono">{printQuotation.quoteNumber}</strong></p>
                      <p><span className="font-semibold">Date:</span> {formatDate(printQuotation.date)}</p>
                      {printQuotation.validUntil && (
                        <p><span className="font-semibold">Valid Until:</span> {formatDate(printQuotation.validUntil)}</p>
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 uppercase">{printQuotation.party?.name}</p>
                      <p className="text-slate-600">{printQuotation.party?.address}</p>
                      <p><span className="font-semibold">Phone:</span> {printQuotation.party?.phone}</p>
                    </div>
                  </div>

                  <table className="w-full text-left my-3 border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-300 bg-slate-100 font-bold">
                        <th className="py-1 px-2">#</th>
                        <th className="py-1 px-2">Equipment Description</th>
                        <th className="py-1 px-2 text-center">Unit</th>
                        <th className="py-1 px-2 text-right">Quoted Qty</th>
                        <th className="py-1 px-2 text-right">Agreed Daily (₹)</th>
                        <th className="py-1 px-2 text-right">Agreed Monthly (₹)</th>
                        <th className="py-1 px-2 text-center">Min Days</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono">
                      {printQuotation.lines.map((l: any, i: number) => (
                        <tr key={i}>
                          <td className="py-1 px-2">{i + 1}</td>
                          <td className="py-1 px-2 font-sans font-medium">{l.item?.name}</td>
                          <td className="py-1 px-2 text-center font-sans">{l.item?.unit}</td>
                          <td className="py-1 px-2 text-right font-bold">{l.qty}</td>
                          <td className="py-1 px-2 text-right font-bold text-slate-800">{formatCurrency(l.agreedDailyRate)}</td>
                          <td className="py-1 px-2 text-right font-bold text-slate-800">{formatCurrency(l.agreedMonthlyRate)}</td>
                          <td className="py-1 px-2 text-center">{l.minRentalDays}d</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-4 pt-4">
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-200 font-mono text-[11px]">
                    <div className="flex items-start gap-3">
                      {company.upiId && printQuotation.cautionDeposit > 0 && (
                        <div className="shrink-0 bg-white p-1 border border-slate-300 rounded shadow-2xs text-center">
                          <UpiQrCode
                            upiId={company.upiId}
                            payeeName={company.companyName}
                            amount={printQuotation.cautionDeposit}
                            transactionNote={`Deposit ${printQuotation.quoteNumber}`}
                            size={75}
                            showLabel={false}
                          />
                          <p className="text-[7px] font-sans font-bold text-slate-700 mt-0.5 uppercase">Caution Deposit UPI</p>
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-slate-700">Commercial Conditions:</p>
                        <p className="text-slate-500">• Transport & loading/unloading at actuals.</p>
                        <p className="text-slate-500">• Minimum hire billing period applies per line.</p>
                        <p className="text-slate-500">• Any damages or shortages charged per standard schedule.</p>
                      </div>
                    </div>
                    <div className="space-y-1 text-right">
                      <p><span className="text-slate-600 font-sans">Required Caution Deposit: </span><strong className="text-emerald-700">{formatCurrency(printQuotation.cautionDeposit)}</strong></p>
                      <p><span className="text-slate-600 font-sans">Est. Transport Fee: </span>{formatCurrency(printQuotation.transportFee)}</p>
                      <p className="text-[10px] text-slate-500">Pay Deposit via UPI: <span className="font-mono font-bold text-slate-800">{company.upiId}</span></p>
                    </div>
                  </div>

                  <div className="pt-8 flex justify-between items-end text-[10px] text-slate-600 border-t border-slate-200 mt-4">
                    <div className="text-center">
                      <div className="w-28 border-b border-slate-400 mb-1" />
                      <span>Contractor Acceptance</span>
                    </div>
                    <div className="text-center">
                      <div className="w-32 border-b border-slate-400 mb-1" />
                      <span>For {company.companyName || 'ERP Demo Model'}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
