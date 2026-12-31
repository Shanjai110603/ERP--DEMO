'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { CreditCard, Plus, CheckCircle2, XCircle, Search, Clock, AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate, formatCurrency } from '@/lib/utils';
import { createVoucherAction, createPaymentReceiptAction, clearPdcAction, bounceChequeAction } from '@/actions/vouchers';

interface VouchersClientProps {
  vouchers: any[];
  parties: any[];
  invoices: any[];
}

export function VouchersClient({
  vouchers = [],
  parties = [],
  invoices = [],
}: VouchersClientProps) {
  const router = useRouter();
  const [addReceiptOpen, setAddReceiptOpen] = React.useState(false);
  const [voucherType, setVoucherType] = React.useState<'RECEIPT' | 'PAYMENT' | 'EXPENSE' | 'CONTRA'>('RECEIPT');
  const [search, setSearch] = React.useState('');
  const [paymentMode, setPaymentMode] = React.useState<any>('UPI');
  const [selectedPartyId, setSelectedPartyId] = React.useState('');
  const [expenseCategory, setExpenseCategory] = React.useState('5010');
  const [contraDirection, setContraDirection] = React.useState<'BANK_TO_CASH' | 'CASH_TO_BANK'>('BANK_TO_CASH');
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  const pendingPDCs = vouchers.filter((v) => v.chequeStatus === 'PENDING_PDC');

  const filtered = React.useMemo(() => {
    return vouchers.filter(
      (v) =>
        v.voucherNo.toLowerCase().includes(search.toLowerCase()) ||
        (v.party?.name && v.party.name.toLowerCase().includes(search.toLowerCase())) ||
        (v.chequeNo && v.chequeNo.includes(search)) ||
        (v.notes && v.notes.toLowerCase().includes(search.toLowerCase()))
    );
  }, [vouchers, search]);

  const handleReceiptSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);

    const res = await createVoucherAction({
      voucherType,
      partyId: voucherType === 'RECEIPT' || voucherType === 'PAYMENT' ? (selectedPartyId || undefined) : undefined,
      invoiceId: voucherType === 'RECEIPT' ? ((formData.get('invoiceId') as string) || undefined) : undefined,
      amount: Number(formData.get('amount')),
      paymentMode,
      date: formData.get('date') as string,
      pdcDate: (formData.get('pdcDate') as string) || null,
      chequeNo: (formData.get('chequeNo') as string) || null,
      chequeBank: (formData.get('chequeBank') as string) || null,
      referenceNo: (formData.get('referenceNo') as string) || null,
      notes: (formData.get('notes') as string) || null,
    });

    if (res.success) {
      setFeedbackMsg(`${voucherType} voucher ${res.voucher?.voucherNo} recorded successfully!`);
      setAddReceiptOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || `Failed to record ${voucherType.toLowerCase()} voucher.`);
    }
  };

  const handleClearPDC = async (id: string) => {
    const res = await clearPdcAction(id);
    if (res.success) {
      setFeedbackMsg('PDC Cheque cleared and posted to Bank & AR General Ledger!');
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to clear cheque');
    }
  };

  const handleBounceCheque = async (id: string) => {
    const res = await bounceChequeAction(id);
    if (res.success) {
      setFeedbackMsg('Cheque marked BOUNCED: Auto-reversal journal created in General Ledger.');
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to bounce cheque');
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

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Financial Vouchers, Receipts & General Ledger Engine</h2>
          <p className="text-xs text-slate-500">Record customer receipts, vendor payments, workshop expenses, and contra transfers with balanced double-entry GL postings</p>
        </div>

        <Button onClick={() => setAddReceiptOpen(true)} className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold shadow-xs">
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          + Record Voucher
        </Button>
      </div>

      {/* Pending PDC Cheque Strip */}
      {pendingPDCs.length > 0 && (
        <div className="p-3 rounded-lg border border-amber-300 bg-amber-50/70 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
            <Clock className="h-4 w-4 text-amber-600" />
            <span>Pending Post-Dated Cheques (PDC) Requiring Presentation</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingPDCs.map((pdc) => (
              <div key={pdc.id} className="p-2.5 rounded bg-white border border-amber-200 shadow-2xs text-xs space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-900 block">{pdc.party?.name}</span>
                    <span className="font-mono text-[10px] text-slate-500">Cheque #{pdc.chequeNo} · {pdc.chequeBank}</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-700">{formatCurrency(pdc.amount)}</span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <span className="text-[10px] text-amber-800 font-medium">PDC Due: {formatDate(pdc.pdcDate)}</span>
                  <div className="flex gap-1">
                    <Button size="sm" onClick={() => handleClearPDC(pdc.id)} className="h-6 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white px-2">
                      Clear
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleBounceCheque(pdc.id)} className="h-6 text-[10px] px-2">
                      Bounce
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Vouchers Table */}
      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              placeholder="Search voucher #, contractor, cheque #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs bg-slate-50 border-slate-200"
            />
          </div>
          <span className="text-xs text-slate-500 font-mono">{filtered.length} Vouchers</span>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Voucher No</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-4">Particulars / Party</th>
                  <th className="py-2.5 px-3">Mode</th>
                  <th className="py-2.5 px-3">Reference / Cheque</th>
                  <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                  <th className="py-2.5 px-3 text-center">Cheque Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80 transition-colors h-11">
                    <td className="py-2 px-4 font-mono font-bold text-slate-900">{v.voucherNo}</td>
                    <td className="py-2 px-3">
                      <Badge
                        variant={
                          v.voucherType === 'RECEIPT'
                            ? 'success'
                            : v.voucherType === 'PAYMENT'
                            ? 'info'
                            : v.voucherType === 'EXPENSE'
                            ? 'warning'
                            : 'outline'
                        }
                        className="text-[9px] py-0 font-bold"
                      >
                        {v.voucherType || 'RECEIPT'}
                      </Badge>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">{formatDate(v.date)}</td>
                    <td className="py-2 px-4 font-semibold text-slate-800">
                      {v.party?.name || (v.notes ? v.notes.slice(0, 30) : 'General Voucher')}
                    </td>
                    <td className="py-2 px-3">
                      <Badge variant="outline" className="font-mono text-[10px] px-1.5">
                        {v.paymentMode}
                      </Badge>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600 truncate max-w-[150px]">
                      {v.chequeNo ? `Chq: ${v.chequeNo}` : v.referenceNo || v.notes || '-'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                      {formatCurrency(v.amount)}
                    </td>
                    <td className="py-2 px-3 text-center">
                      {v.chequeStatus === 'CLEARED' && <Badge variant="success" className="text-[9px] py-0">CLEARED</Badge>}
                      {v.chequeStatus === 'PENDING_PDC' && <Badge variant="warning" className="text-[9px] py-0">PENDING PDC</Badge>}
                      {v.chequeStatus === 'BOUNCED' && <Badge variant="danger" className="text-[9px] py-0">BOUNCED</Badge>}
                      {!v.chequeStatus && <span className="text-slate-400 font-mono">-</span>}
                    </td>
                    <td className="py-2 px-4 text-right">
                      {v.chequeStatus === 'CLEARED' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleBounceCheque(v.id)}
                          className="h-6 text-[10px] text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                        >
                          Mark Bounced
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

      {/* Record Voucher Modal */}
      <Dialog open={addReceiptOpen} onOpenChange={setAddReceiptOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Record Financial Voucher</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleReceiptSubmit} className="space-y-3.5 text-xs">
            {/* Voucher Type Tabs */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Voucher Type *</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['RECEIPT', 'PAYMENT', 'EXPENSE', 'CONTRA'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setVoucherType(t)}
                    className={`py-1.5 px-2 rounded-md font-bold text-[11px] border transition-all ${
                      voucherType === t
                        ? t === 'RECEIPT'
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                          : t === 'PAYMENT'
                          ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                          : t === 'EXPENSE'
                          ? 'bg-amber-600 border-amber-600 text-white shadow-xs'
                          : 'bg-purple-600 border-purple-600 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Party / Contractor for Receipt and Payment */}
            {(voucherType === 'RECEIPT' || voucherType === 'PAYMENT') && (
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {voucherType === 'RECEIPT' ? 'Received From (Contractor) *' : 'Paid To (Party / Vendor) *'}
                </label>
                <select
                  value={selectedPartyId}
                  onChange={(e) => setSelectedPartyId(e.target.value)}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Select Contractor / Party...</option>
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Expense Account for Expense */}
            {voucherType === 'EXPENSE' && (
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Expense Account Category *</label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                >
                  <option value="5010">5010 - Yard Maintenance & Welding Rods</option>
                  <option value="5020">5020 - Vehicle Freight & GTA Hire Charges</option>
                  <option value="5030">5030 - Hamali & Loading/Unloading Labor Wages</option>
                  <option value="5040">5040 - Yard Rent & Office Electricity</option>
                  <option value="5050">5050 - Machinery Diesel & Engine Oil</option>
                </select>
              </div>
            )}

            {/* Contra Direction */}
            {voucherType === 'CONTRA' && (
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Internal Transfer Type *</label>
                <select
                  value={contraDirection}
                  onChange={(e) => setContraDirection(e.target.value as any)}
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                >
                  <option value="BANK_TO_CASH">Bank Withdrawal (SBI Current A/c → Yard Petty Cash)</option>
                  <option value="CASH_TO_BANK">Cash Deposit (Yard Petty Cash → SBI Current A/c)</option>
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Amount (₹) *</label>
                <Input name="amount" type="number" step="0.01" required className="h-8 text-xs font-mono font-bold text-emerald-700 text-right" />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Voucher Date *</label>
                <Input name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} required className="h-8 text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Mode *</label>
                <select
                  value={paymentMode}
                  onChange={(e: any) => setPaymentMode(e.target.value)}
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-medium"
                >
                  <option value="UPI">UPI / GPay / PhonePe</option>
                  <option value="NEFT_RTGS">Bank NEFT / RTGS</option>
                  <option value="CASH">Cash Counter (Yard)</option>
                  <option value="CHEQUE">Cheque / Demand Draft / PDC</option>
                  {voucherType === 'RECEIPT' && <option value="DEPOSIT_ADJUST">Caution Deposit Offset</option>}
                </select>
              </div>

              {voucherType === 'RECEIPT' ? (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Against Tax Invoice (Optional)</label>
                  <select name="invoiceId" className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                    <option value="">General On-Account</option>
                    {invoices.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNo} (Due: ₹{(inv.grandTotal - inv.paidAmount).toFixed(0)})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Particulars / Remarks</label>
                  <Input name="notes" placeholder="e.g. Site loading labor cash payout" className="h-8 text-xs" />
                </div>
              )}
            </div>

            {paymentMode === 'CHEQUE' && (
              <div className="p-2.5 rounded bg-amber-50/60 border border-amber-200 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-amber-900 block">Cheque Number *</label>
                    <Input name="chequeNo" placeholder="6-digit cheque #" required className="h-7 text-xs bg-white font-mono" />
                  </div>
                  <div>
                    <label className="text-[10px] text-amber-900 block">Drawee Bank Name</label>
                    <Input name="chequeBank" placeholder="e.g. HDFC Bank, Pollachi" className="h-7 text-xs bg-white" />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-amber-900 block">PDC Clearing Date (if post-dated)</label>
                  <Input name="pdcDate" type="date" className="h-7 text-xs bg-white font-mono" />
                </div>
              </div>
            )}

            <div>
              <label className="font-semibold text-slate-700 block mb-1">UTR / Cheque / Transaction Ref</label>
              <Input name="referenceNo" placeholder="UTR or Transaction ID" className="h-8 text-xs font-mono" />
            </div>

            <DialogFooter className="pt-3">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddReceiptOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">
                Post {voucherType} & Update Ledger
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

