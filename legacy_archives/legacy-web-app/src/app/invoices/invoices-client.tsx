'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  FileCheck2,
  Printer,
  Share2,
  Download,
  Search,
  Filter,
  FileCode,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  FileMinus2,
  X,
  Edit,
  Trash2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate, formatCurrency } from '@/lib/utils';
import { generateTallyPrimeSalesXML, generateEWayBillJSON } from '@/lib/engines/export-engine';
import { createCreditDebitNoteAction, updateInvoicePaymentStatusAction } from '@/actions/invoices';
import { updateInvoiceAction } from '@/actions/billing';
import { UpiQrCode } from '@/components/ui/upi-qr-code';

interface InvoicesClientProps {
  invoices: any[];
  parties: any[];
  equipment: any[];
  company: any;
}

export function InvoicesClient({
  invoices = [],
  parties = [],
  equipment = [],
  company = {},
}: InvoicesClientProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'UNPAID' | 'PARTIAL' | 'PAID'>('ALL');
  const [printInvoice, setPrintInvoice] = React.useState<any | null>(null);
  const [printLayout, setPrintLayout] = React.useState<'A4' | 'THERMAL'>('A4');
  const [noteInvoice, setNoteInvoice] = React.useState<any | null>(null);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  // Payment Status Dialog State
  const [paymentInvoice, setPaymentInvoice] = React.useState<any | null>(null);
  const [payStatus, setPayStatus] = React.useState<'PAID' | 'PARTIAL' | 'UNPAID'>('PAID');
  const [payAmount, setPayAmount] = React.useState<number>(0);
  const [payMode, setPayMode] = React.useState<'UPI' | 'NEFT_RTGS' | 'CASH' | 'CHEQUE' | 'DEPOSIT_ADJUST'>('UPI');
  const [payDate, setPayDate] = React.useState<string>(new Date().toISOString().split('T')[0]);
  const [payRef, setPayRef] = React.useState<string>('');
  const [payNotes, setPayNotes] = React.useState<string>('');
  const [isSavingPayment, setIsSavingPayment] = React.useState<boolean>(false);

  // Edit Invoice State
  const [editingInvoice, setEditingInvoice] = React.useState<any | null>(null);
  const [editPartyId, setEditPartyId] = React.useState('');
  const [editDocType, setEditDocType] = React.useState<'TAX_INVOICE' | 'BILL_OF_SUPPLY' | 'ESTIMATE'>('TAX_INVOICE');
  const [editTaxMode, setEditTaxMode] = React.useState<'EXCLUSIVE' | 'INCLUSIVE' | 'EXEMPT'>('EXCLUSIVE');
  const [editStatus, setEditStatus] = React.useState<'UNPAID' | 'PARTIAL' | 'PAID'>('UNPAID');
  const [editPaidAmount, setEditPaidAmount] = React.useState<number>(0);
  const [editBillingFrom, setEditBillingFrom] = React.useState('');
  const [editBillingTo, setEditBillingTo] = React.useState('');
  const [editNotes, setEditNotes] = React.useState('');
  const [editLines, setEditLines] = React.useState<
    {
      section: 'RENTAL' | 'TRANSPORT' | 'HAMALI' | 'DAMAGE' | 'SHORTAGE' | 'DEPOSIT_ADJUST';
      itemId?: string | null;
      description: string;
      hsnSacCode: string;
      qty: number;
      days: number;
      rate: number;
      taxableAmount: number;
      appliedGstPct: number;
    }[]
  >([]);
  const [isSavingEdit, setIsSavingEdit] = React.useState(false);

  const editParty = React.useMemo(() => {
    return parties.find((p) => p.id === editPartyId) || editingInvoice?.party;
  }, [parties, editPartyId, editingInvoice]);

  const editIsInterState = (editParty?.stateCode || '33') !== (company?.stateCode || '33');

  const editTotals = React.useMemo(() => {
    let subtotal = 0;
    let totalTax = 0;

    editLines.forEach((l) => {
      const taxable = Number(l.taxableAmount) || 0;
      subtotal += taxable;
      if (editTaxMode !== 'EXEMPT') {
        const gstPct = Number(l.appliedGstPct) || 0;
        const tax = Math.round((taxable * (gstPct / 100)) * 100) / 100;
        totalTax += tax;
      }
    });

    const gross = subtotal + totalTax;
    const grandTotal = Math.round(gross);
    const roundOff = Math.round((grandTotal - gross) * 100) / 100;

    return {
      subtotal,
      cgst: editIsInterState ? 0 : Math.round((totalTax / 2) * 100) / 100,
      sgst: editIsInterState ? 0 : Math.round((totalTax / 2) * 100) / 100,
      igst: editIsInterState ? totalTax : 0,
      roundOff,
      grandTotal,
    };
  }, [editLines, editTaxMode, editIsInterState]);

  const handleOpenEdit = (inv: any) => {
    setEditingInvoice(inv);
    setEditPartyId(inv.partyId || inv.party?.id || (parties[0]?.id || ''));
    setEditDocType(inv.docType || 'TAX_INVOICE');
    setEditTaxMode(inv.taxMode || 'EXCLUSIVE');
    setEditStatus(inv.status || 'UNPAID');
    setEditPaidAmount(parseFloat(inv.paidAmount?.toString() || '0'));
    setEditBillingFrom(
      inv.billingFrom ? new Date(inv.billingFrom).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
    );
    setEditBillingTo(
      inv.billingTo ? new Date(inv.billingTo).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
    );
    setEditNotes(inv.notes || '');
    setEditLines(
      inv.lines && inv.lines.length > 0
        ? inv.lines.map((l: any) => ({
            section: l.section || 'RENTAL',
            itemId: l.itemId || null,
            description: l.description || l.item?.name || 'Centering Equipment Rental',
            hsnSacCode: l.hsnSacCode || '997312',
            qty: Number(l.qty) || 1,
            days: Number(l.days) || 1,
            rate: Number(l.rate) || 0,
            taxableAmount: Number(l.taxableAmount) || Math.round((Number(l.qty) * Number(l.days) * Number(l.rate)) * 100) / 100,
            appliedGstPct: Number(l.appliedGstPct) !== undefined ? Number(l.appliedGstPct) : 18,
          }))
        : [
            {
              section: 'RENTAL' as const,
              itemId: equipment[0]?.id || null,
              description: equipment[0]?.name || 'Centering Equipment',
              hsnSacCode: '997312',
              qty: 100,
              days: 30,
              rate: equipment[0]?.dailyRate ? Number(equipment[0].dailyRate) : 2.5,
              taxableAmount: 7500,
              appliedGstPct: 18,
            },
          ]
    );
  };

  const handleOpenPaymentModal = (inv: any) => {
    setPaymentInvoice(inv);
    const balance = Math.max(0, inv.grandTotal - inv.paidAmount);
    setPayStatus(balance === 0 && inv.grandTotal > 0 ? 'PAID' : 'PAID');
    setPayAmount(balance > 0 ? balance : inv.grandTotal);
    setPayMode('UPI');
    setPayDate(new Date().toISOString().split('T')[0]);
    setPayRef('');
    setPayNotes('');
  };

  const handleSavePaymentStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentInvoice) return;
    setIsSavingPayment(true);
    setFeedbackMsg(null);
    setFeedbackError(null);

    try {
      const res = await updateInvoicePaymentStatusAction({
        invoiceId: paymentInvoice.id,
        status: payStatus,
        paidAmount: payStatus === 'UNPAID' ? 0 : Number(payAmount),
        paymentMode: payMode,
        date: new Date(payDate),
        referenceNo: payRef || undefined,
        notes: payNotes || undefined,
      });

      if (res.success) {
        setFeedbackMsg(`Payment status for Invoice ${paymentInvoice.invoiceNo} successfully updated to ${payStatus}!`);
        setPaymentInvoice(null);
        router.refresh();
      } else {
        setFeedbackError(res.error || 'Failed to update payment status.');
      }
    } catch (err: any) {
      setFeedbackError(err.message || 'Error updating payment status');
    } finally {
      setIsSavingPayment(false);
    }
  };

  const updateEditLine = (index: number, patch: Partial<(typeof editLines)[0]>) => {
    setEditLines((prev) => {
      const updated = [...prev];
      const cur = { ...updated[index]!, ...patch };

      if ('qty' in patch || 'days' in patch || 'rate' in patch || 'section' in patch) {
        if (cur.section === 'RENTAL') {
          cur.taxableAmount = Math.round(Number(cur.qty) * Number(cur.days) * Number(cur.rate) * 100) / 100;
        } else {
          cur.taxableAmount = Math.round(Number(cur.qty) * Number(cur.rate) * 100) / 100;
        }
      }
      updated[index] = cur;
      return updated;
    });
  };

  const removeEditLine = (index: number) => {
    setEditLines((prev) => prev.filter((_, i) => i !== index));
  };

  const addEditLine = (section: 'RENTAL' | 'TRANSPORT' | 'HAMALI' | 'DAMAGE') => {
    if (section === 'RENTAL') {
      const defaultEq = equipment[0];
      setEditLines((prev) => [
        ...prev,
        {
          section: 'RENTAL',
          itemId: defaultEq?.id || null,
          description: defaultEq?.name || 'Centering Rental Item',
          hsnSacCode: '997312',
          qty: 50,
          days: 30,
          rate: defaultEq?.dailyRate ? Number(defaultEq.dailyRate) : 2.5,
          taxableAmount: 50 * 30 * (defaultEq?.dailyRate ? Number(defaultEq.dailyRate) : 2.5),
          appliedGstPct: 18,
        },
      ]);
    } else if (section === 'TRANSPORT') {
      setEditLines((prev) => [
        ...prev,
        {
          section: 'TRANSPORT',
          itemId: null,
          description: 'Lorry Freight & Site Delivery Charges',
          hsnSacCode: '996511',
          qty: 1,
          days: 1,
          rate: 3500,
          taxableAmount: 3500,
          appliedGstPct: 5,
        },
      ]);
    } else if (section === 'HAMALI') {
      setEditLines((prev) => [
        ...prev,
        {
          section: 'HAMALI',
          itemId: null,
          description: 'Loading & Yard Handling Charges',
          hsnSacCode: '996719',
          qty: 1,
          days: 1,
          rate: 1200,
          taxableAmount: 1200,
          appliedGstPct: 18,
        },
      ]);
    } else {
      setEditLines((prev) => [
        ...prev,
        {
          section: 'DAMAGE',
          itemId: null,
          description: 'Equipment Repair & Straightening Fee',
          hsnSacCode: '998719',
          qty: 1,
          days: 1,
          rate: 1500,
          taxableAmount: 1500,
          appliedGstPct: 18,
        },
      ]);
    }
  };

  const handleSaveEditInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInvoice) return;
    if (editLines.length === 0) {
      setFeedbackError('Invoice must have at least one line item.');
      return;
    }

    setIsSavingEdit(true);
    setFeedbackMsg(null);
    setFeedbackError(null);

    try {
      const res = await updateInvoiceAction({
        invoiceId: editingInvoice.id,
        partyId: editPartyId,
        billingFrom: new Date(editBillingFrom),
        billingTo: new Date(editBillingTo),
        docType: editDocType,
        taxMode: editTaxMode,
        status: editStatus,
        paidAmount: editPaidAmount,
        notes: editNotes,
        isInterState: editIsInterState,
        lines: editLines,
      });

      if (res.success) {
        setFeedbackMsg(`Tax Invoice ${editingInvoice.invoiceNo} successfully updated and re-posted to General Ledger!`);
        setEditingInvoice(null);
        router.refresh();
      } else {
        setFeedbackError(res.error || 'Failed to update invoice.');
      }
    } catch (err: any) {
      setFeedbackError(err.message || 'Error updating invoice');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const filtered = React.useMemo(() => {
    return invoices.filter((inv) => {
      const matchStatus = statusFilter === 'ALL' || inv.status === statusFilter;
      const matchSearch =
        inv.invoiceNo.toLowerCase().includes(search.toLowerCase()) ||
        inv.party?.name.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [invoices, statusFilter, search]);

  const handleDownloadTallyXML = (invoice: any) => {
    const xml = generateTallyPrimeSalesXML(invoice, company);
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Tally_${invoice.invoiceNo}.xml`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadEWayBill = (invoice: any) => {
    const json = generateEWayBillJSON(invoice, company);
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EWayBill_${invoice.invoiceNo}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateNoteSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!noteInvoice) return;
    setFeedbackMsg(null);
    setFeedbackError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createCreditDebitNoteAction({
      invoiceId: noteInvoice.id,
      noteType: formData.get('noteType') as 'CREDIT_NOTE' | 'DEBIT_NOTE',
      reason: formData.get('reason') as string,
      taxableAmount: Number(formData.get('taxableAmount')),
      gstPct: Number(formData.get('gstPct') || 18),
    });

    if (res.success) {
      setFeedbackMsg(`Note ${res.note?.noteNo} posted to General Ledger and linked to ${noteInvoice.invoiceNo}!`);
      setNoteInvoice(null);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to issue note.');
    }
  };

  const getWhatsAppShareUrl = (inv: any) => {
    const text = `*${company.companyName}*%0A*TAX INVOICE:* ${inv.invoiceNo}%0A*Date:* ${formatDate(inv.createdAt)}%0A*Billed To:* ${inv.party?.name}%0A*Grand Total:* ₹${inv.grandTotal.toFixed(2)}%0A*Paid Amount:* ₹${inv.paidAmount.toFixed(2)}%0A*Balance Due:* ₹${(inv.grandTotal - inv.paidAmount).toFixed(2)}%0A*Status:* ${inv.status}%0A%0A_Bank Details:_%0A${company.bankName} | A/C: ${company.accountNo} | IFSC: ${company.ifsc}%0AUPI: ${company.upiId}`;
    const phone = inv.party?.phone ? inv.party.phone.replace(/[^0-9]/g, '') : '';
    return `https://wa.me/${phone}?text=${text}`;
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
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Tax Invoices, Bills of Supply & Notes</h2>
          <p className="text-xs text-slate-500">
            GST-compliant invoices, Credit/Debit Notes, A4 & thermal print layouts, Tally XML & E-Way Bill JSON exports
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => router.push('/billing')}
            className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold shadow-xs"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            + New Rental Bill
          </Button>
        </div>
      </div>

      {/* Invoices List */}
      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs">
            {(['ALL', 'UNPAID', 'PARTIAL', 'PAID'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  statusFilter === s ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s === 'ALL' ? 'All Invoices' : s}
              </button>
            ))}
          </div>

          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              placeholder="Search invoice #, contractor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs bg-slate-50 border-slate-200"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Invoice #</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-4">Contractor</th>
                  <th className="py-2.5 px-3">Tax Type</th>
                  <th className="py-2.5 px-3 text-right">Taxable (₹)</th>
                  <th className="py-2.5 px-3 text-right">Grand Total (₹)</th>
                  <th className="py-2.5 px-3 text-right">Balance Due (₹)</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((inv) => {
                  const balance = inv.grandTotal - inv.paidAmount;

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors h-11">
                      <td className="py-2 px-4 font-mono font-bold text-slate-900">{inv.invoiceNo}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{formatDate(inv.createdAt)}</td>

                      <td className="py-2 px-4 font-semibold text-slate-800">
                        <span className="block truncate max-w-[180px]">{inv.party?.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {inv.party?.stateCode === '33' ? 'TN' : 'Inter-State'}
                        </span>
                      </td>

                      <td className="py-2 px-3 font-mono">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 font-semibold">
                          {inv.isInterState ? 'IGST 18%' : 'CGST+SGST'}
                        </span>
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-medium text-slate-700">
                        {formatCurrency(inv.subtotal)}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(inv.grandTotal)}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-bold text-rose-700">
                        {formatCurrency(balance)}
                      </td>

                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenPaymentModal(inv)}
                          className="group focus:outline-none transition-transform active:scale-95"
                          title="Click to Record Payment or Change Payment Status"
                        >
                          {inv.status === 'PAID' && (
                            <Badge variant="success" className="text-[10px] py-0 px-2 font-mono group-hover:ring-1 group-hover:ring-emerald-500 cursor-pointer">
                              PAID ✎
                            </Badge>
                          )}
                          {inv.status === 'PARTIAL' && (
                            <Badge variant="warning" className="text-[10px] py-0 px-2 font-mono group-hover:ring-1 group-hover:ring-amber-500 cursor-pointer">
                              PARTIAL ✎
                            </Badge>
                          )}
                          {inv.status === 'UNPAID' && (
                            <Badge variant="danger" className="text-[10px] py-0 px-2 font-mono group-hover:ring-1 group-hover:ring-rose-500 cursor-pointer">
                              UNPAID ✎
                            </Badge>
                          )}
                        </button>
                      </td>

                      <td className="py-2 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenPaymentModal(inv)}
                            className="h-7 px-2 text-[10px] border-emerald-300 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100 font-semibold"
                            title="Record Payment or Change Status"
                          >
                            <CreditCard className="h-3 w-3 mr-1 text-emerald-700" /> Pay / Status
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEdit(inv)}
                            className="h-7 px-2 text-[10px] border-slate-300 text-blue-700 hover:bg-blue-50 font-semibold"
                            title="Edit Tax Invoice & Line Items"
                          >
                            <Edit className="h-3 w-3 mr-1" /> Edit
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              window.open(`/print/invoice/${inv.id}`, '_blank');
                            }}
                            className="h-7 px-2 text-[10px] border-slate-300 text-slate-800 hover:bg-slate-50 font-semibold"
                            title="Open Full Print Window"
                          >
                            <ExternalLink className="h-3 w-3 mr-1 text-slate-600" /> Print
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setNoteInvoice(inv)}
                            className="h-7 px-2 text-[10px] border-slate-300 text-purple-700 hover:bg-purple-50"
                            title="Issue Credit or Debit Note"
                          >
                            <FileMinus2 className="h-3 w-3 mr-1" /> Note
                          </Button>

                          <a
                            href={getWhatsAppShareUrl(inv)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center h-7 px-2 text-[10px] rounded-md font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            title="WhatsApp Share"
                          >
                            <Share2 className="h-3 w-3 mr-1" /> WA
                          </a>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadTallyXML(inv)}
                            className="h-7 px-1.5 text-[10px] border-slate-300 text-teal-700 hover:bg-teal-50"
                            title="Download Tally Prime XML"
                          >
                            <FileSpreadsheet className="h-3 w-3" />
                          </Button>

                          {inv.grandTotal >= 50000 && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownloadEWayBill(inv)}
                              className="h-7 px-1.5 text-[10px] border-slate-300 text-amber-700 hover:bg-amber-50"
                              title="Download E-Way Bill JSON"
                            >
                              <FileCode className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Credit / Debit Note Modal */}
      {noteInvoice && (
        <Dialog open={!!noteInvoice} onOpenChange={() => setNoteInvoice(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">
                Issue Credit or Debit Note ({noteInvoice.invoiceNo})
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleCreateNoteSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contractor</label>
                <Input defaultValue={noteInvoice.party?.name} disabled className="h-8 text-xs bg-slate-100 font-medium" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Note Type *</label>
                  <select name="noteType" className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold">
                    <option value="CREDIT_NOTE">Credit Note (Reduces Due)</option>
                    <option value="DEBIT_NOTE">Debit Note (Increases Due)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">GST Rate (%) *</label>
                  <select name="gstPct" defaultValue="18" className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-mono">
                    <option value="0">0% (Exempt)</option>
                    <option value="5">5%</option>
                    <option value="12">12%</option>
                    <option value="18">18%</option>
                    <option value="28">28%</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Taxable Amount (₹) *</label>
                <Input name="taxableAmount" type="number" step="0.01" required placeholder="Base amount before GST" className="h-8 text-xs font-mono font-bold" />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Reason for Note *</label>
                <Input name="reason" placeholder="e.g. Rate discount on slab shuttering, rain waiver" required className="h-8 text-xs" />
              </div>

              <p className="text-[11px] text-purple-900 bg-purple-50 p-2.5 rounded border border-purple-200">
                ✓ Automatically posts a balanced Journal Entry into the General Ledger, reversing/adjusting Income, Output GST, and Accounts Receivable!
              </p>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setNoteInvoice(null)}>Cancel</Button>
                <Button type="submit" size="sm" className="bg-purple-600 text-white hover:bg-purple-700 font-semibold">
                  Issue Note & Post to Ledger
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* GST Tax Invoice Print Preview Dialog */}
      {printInvoice && (
        <Dialog open={!!printInvoice} onOpenChange={() => setPrintInvoice(null)}>
          <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto bg-slate-100/90 p-4 sm:p-6">
            <DialogHeader className="no-print">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <DialogTitle className="text-base font-bold text-slate-900">
                  GST Tax Invoice ({printLayout})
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
                    onClick={() => window.open(`/print/invoice/${printInvoice.id}?layout=${printLayout}`, '_blank')}
                    className="text-xs font-semibold shadow-xs border-slate-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5 mr-1" /> Open Print Window
                  </Button>
                  <Button size="sm" onClick={() => window.print()} className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs">
                    <Printer className="h-3.5 w-3.5 mr-1" /> Print Document
                  </Button>
                </div>
              </div>
            </DialogHeader>

            {/* Print Document: Dedicated 80mm Thermal Slip vs Standard A4 Sheet */}
            {printLayout === 'THERMAL' ? (
              <div className="thermal-receipt-container w-[76mm] max-w-[76mm] mx-auto p-2.5 bg-white text-black font-mono text-[11px] leading-tight border border-slate-300 rounded shadow-xs my-2">
                {/* Header */}
                <div className="text-center pb-2 border-b border-dashed border-black">
                  <h3 className="font-extrabold text-sm uppercase tracking-tight">{company.companyName}</h3>
                  <p className="text-[10px]">{company.address}, {company.city}</p>
                  <p className="text-[10px] font-bold">GSTIN: {company.gstin} | PH: {company.phone}</p>
                  <div className="inline-block mt-1 px-2 py-0.5 border border-black font-bold uppercase text-[10px]">
                    {printInvoice.docType.replace(/_/g, ' ')}
                  </div>
                </div>

                {/* Details */}
                <div className="py-2 border-b border-dashed border-black text-[10px] space-y-0.5">
                  <div className="flex justify-between">
                    <span>INV NO: <strong>{printInvoice.invoiceNo}</strong></span>
                    <span>{formatDate(printInvoice.createdAt)}</span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>PERIOD:</span>
                    <span>{formatDate(printInvoice.billingFrom)} - {formatDate(printInvoice.billingTo)}</span>
                  </div>
                  <div className="pt-1 mt-1 border-t border-dotted border-slate-300">
                    <p className="font-bold uppercase text-[11px] truncate">{printInvoice.party?.name}</p>
                    <p className="text-[10px] text-slate-600 truncate">{printInvoice.party?.address}</p>
                    <p className="text-[10px]">GSTIN: {printInvoice.party?.gstin || 'Unregistered'}</p>
                  </div>
                </div>

                {/* Line Items */}
                <div className="py-2 border-b border-dashed border-black space-y-1.5 text-[10px]">
                  <div className="flex justify-between font-bold border-b border-black pb-0.5 text-[9px] uppercase">
                    <span>Item / Particulars</span>
                    <span>Amount (₹)</span>
                  </div>
                  {printInvoice.lines.map((l: any, i: number) => (
                    <div key={i} className="space-y-0.5">
                      <div className="font-semibold text-slate-900 leading-tight">
                        {l.description}
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-700">
                        <span>
                          {l.qty} qty × {l.days}d @ ₹{l.rate} ({l.appliedGstPct}% GST)
                        </span>
                        <span className="font-bold text-black font-mono">
                          ₹{l.lineTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="py-2 border-b border-dashed border-black text-[10px] space-y-1">
                  <div className="flex justify-between">
                    <span>Taxable Subtotal:</span>
                    <span className="font-mono">₹{printInvoice.subtotal.toFixed(2)}</span>
                  </div>
                  {printInvoice.isInterState ? (
                    <div className="flex justify-between">
                      <span>IGST:</span>
                      <span className="font-mono">₹{printInvoice.totalIgst.toFixed(2)}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span>CGST:</span>
                        <span className="font-mono">₹{printInvoice.totalCgst.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST:</span>
                        <span className="font-mono">₹{printInvoice.totalSgst.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  {printInvoice.roundOff !== 0 && (
                    <div className="flex justify-between text-[9px]">
                      <span>Round Off:</span>
                      <span className="font-mono">₹{printInvoice.roundOff.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs font-black border-t border-black pt-1">
                    <span>GRAND TOTAL:</span>
                    <span className="font-mono">₹{printInvoice.grandTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-emerald-800 font-semibold">
                    <span>Paid Amount:</span>
                    <span className="font-mono">₹{printInvoice.paidAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-rose-800">
                    <span>Balance Due:</span>
                    <span className="font-mono">₹{(printInvoice.grandTotal - printInvoice.paidAmount).toFixed(2)}</span>
                  </div>
                </div>

                {/* Bank / UPI & Bharat UPI QR */}
                <div className="py-2 border-b border-dashed border-black text-[9px] space-y-1">
                  <p className="font-bold uppercase">Payment Remittance & Instant UPI:</p>
                  {company.upiId && (
                    <div className="flex flex-col items-center justify-center my-1.5 p-1 bg-white border border-black rounded-xs">
                      <UpiQrCode
                        upiId={company.upiId}
                        payeeName={company.companyName}
                        amount={printInvoice.grandTotal - printInvoice.paidAmount > 0 ? printInvoice.grandTotal - printInvoice.paidAmount : printInvoice.grandTotal}
                        transactionNote={printInvoice.invoiceNo}
                        size={80}
                        showLabel={false}
                      />
                      <p className="text-[8px] font-mono font-bold mt-0.5">SCAN TO PAY VIA UPI</p>
                    </div>
                  )}
                  <p>Bank: {company.bankName} | A/C: {company.accountNo}</p>
                  <p>IFSC: {company.ifsc} | UPI: {company.upiId}</p>
                </div>

                {/* Signatures */}
                <div className="pt-4 pb-1 text-center text-[9px] space-y-2">
                  <p className="text-[8px] text-slate-500">Thank you for your business!</p>
                  <div className="flex justify-between pt-3 text-[9px]">
                    <span>Customer Sign</span>
                    <span>For {company.companyName}</span>
                  </div>
                </div>
              </div>
            ) : (
              /* A4 Tax Invoice Layout: True 210mm x 297mm Standard */
              <div className="a4-print-document mx-auto p-8 sm:p-10 bg-white text-slate-900 shadow-lg border border-slate-200 text-xs flex flex-col justify-between my-2">
                <div className="space-y-4">
                  {/* Header */}
                  <div className="text-center pb-3 border-b-2 border-slate-800">
                    <h3 className="font-extrabold text-lg uppercase tracking-tight">{company.companyName}</h3>
                    <p className="text-[11px] text-slate-600">{company.address}, {company.city} - {company.stateCode}</p>
                    <p className="text-[11px] font-mono font-semibold">
                      GSTIN: {company.gstin} | PAN: {company.pan} | PH: {company.phone}
                    </p>
                    <div className="inline-block mt-2 px-4 py-1 bg-slate-100 border border-slate-400 rounded font-black uppercase tracking-wider text-xs">
                      {printInvoice.docType.replace(/_/g, ' ')}
                    </div>
                  </div>

                  {/* Bill To & Invoice Info */}
                  <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-[11px]">
                    <div>
                      <p><span className="font-semibold">Invoice No:</span> <strong className="font-mono">{printInvoice.invoiceNo}</strong></p>
                      <p><span className="font-semibold">Invoice Date:</span> {formatDate(printInvoice.createdAt)}</p>
                      <p><span className="font-semibold">Billing Period:</span> {formatDate(printInvoice.billingFrom)} to {formatDate(printInvoice.billingTo)}</p>
                      <p><span className="font-semibold">Place of Supply:</span> {printInvoice.isInterState ? 'Kerala (32)' : 'Tamil Nadu (33)'}</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 uppercase">{printInvoice.party?.name}</p>
                      <p className="text-slate-600">{printInvoice.party?.address}</p>
                      <p><span className="font-semibold">GSTIN:</span> {printInvoice.party?.gstin || 'Unregistered'}</p>
                      <p><span className="font-semibold">State:</span> {printInvoice.party?.stateCode === '33' ? 'Tamil Nadu (33)' : 'Kerala (32)'}</p>
                    </div>
                  </div>

                  {/* Table of Lines */}
                  <table className="w-full text-left my-3 border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-300 bg-slate-100 font-bold">
                        <th className="py-1 px-2">#</th>
                        <th className="py-1 px-2">Description</th>
                        <th className="py-1 px-2">HSN/SAC</th>
                        <th className="py-1 px-2 text-right">Qty</th>
                        <th className="py-1 px-2 text-right">Days</th>
                        <th className="py-1 px-2 text-right">Rate</th>
                        <th className="py-1 px-2 text-right">Taxable</th>
                        <th className="py-1 px-2 text-right">GST %</th>
                        <th className="py-1 px-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono">
                      {printInvoice.lines.map((l: any, i: number) => (
                        <tr key={i}>
                          <td className="py-1 px-2">{i + 1}</td>
                          <td className="py-1 px-2 font-sans font-medium">{l.description}</td>
                          <td className="py-1 px-2">{l.hsnSacCode}</td>
                          <td className="py-1 px-2 text-right">{l.qty}</td>
                          <td className="py-1 px-2 text-right">{l.days}</td>
                          <td className="py-1 px-2 text-right">{formatCurrency(l.rate)}</td>
                          <td className="py-1 px-2 text-right">{formatCurrency(l.taxableAmount)}</td>
                          <td className="py-1 px-2 text-right">{l.appliedGstPct}%</td>
                          <td className="py-1 px-2 text-right font-bold">{formatCurrency(l.lineTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-4 pt-4">
                  {/* Totals & Tax Summary */}
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t-2 border-slate-300 font-mono text-[11px]">
                    <div className="flex items-start gap-4">
                      {company.upiId && (
                        <div className="shrink-0 bg-white p-1.5 border border-slate-300 rounded shadow-2xs text-center">
                          <UpiQrCode
                            upiId={company.upiId}
                            payeeName={company.companyName}
                            amount={printInvoice.grandTotal - printInvoice.paidAmount > 0 ? printInvoice.grandTotal - printInvoice.paidAmount : printInvoice.grandTotal}
                            transactionNote={printInvoice.invoiceNo}
                            size={90}
                            showLabel={false}
                          />
                          <p className="text-[8px] font-sans font-bold text-slate-800 mt-1 uppercase tracking-tight">Scan & Pay UPI</p>
                        </div>
                      )}
                      <div>
                        <h5 className="font-sans font-bold text-slate-800 uppercase mb-1">Bank Remittance & Instant Settlement</h5>
                        <p className="text-slate-600">Bank: {company.bankName}</p>
                        <p className="text-slate-600">A/C: {company.accountNo}</p>
                        <p className="text-slate-600">IFSC: {company.ifsc}</p>
                        <p className="text-slate-600">UPI ID: <strong className="font-mono text-slate-900">{company.upiId}</strong></p>
                        <p className="text-[10px] text-emerald-700 font-semibold mt-1">GPay · PhonePe · Paytm · BHIM</p>
                      </div>
                    </div>

                    <div className="space-y-1 text-right">
                      <p><span className="text-slate-600 font-sans">Subtotal: </span>{formatCurrency(printInvoice.subtotal)}</p>
                      {printInvoice.isInterState ? (
                        <p><span className="text-slate-600 font-sans">IGST: </span>{formatCurrency(printInvoice.totalIgst)}</p>
                      ) : (
                        <>
                          <p><span className="text-slate-600 font-sans">CGST: </span>{formatCurrency(printInvoice.totalCgst)}</p>
                          <p><span className="text-slate-600 font-sans">SGST: </span>{formatCurrency(printInvoice.totalSgst)}</p>
                        </>
                      )}
                      <p><span className="text-slate-600 font-sans">Round Off: </span>{formatCurrency(printInvoice.roundOff)}</p>
                      <p className="text-sm font-bold text-slate-900 border-t border-slate-300 pt-1">
                        <span className="font-sans">Grand Total: </span>{formatCurrency(printInvoice.grandTotal)}
                      </p>
                    </div>
                  </div>

                  {/* Signatures */}
                  <div className="pt-8 flex justify-between items-end text-[10px] text-slate-600 border-t border-slate-200">
                    <div>
                      <p>Customer Seal & Signature</p>
                    </div>
                    <div className="text-right">
                      <p>For {company.companyName}</p>
                      <p className="mt-6 font-bold">Authorised Signatory</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Invoice Modal */}
      {editingInvoice && (
        <Dialog open={!!editingInvoice} onOpenChange={() => setEditingInvoice(null)}>
          <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between pr-8">
                <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Edit className="h-5 w-5 text-blue-600" />
                  Edit Tax Invoice ({editingInvoice.invoiceNo})
                </DialogTitle>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700">
                    {editIsInterState ? 'INTER-STATE (IGST)' : 'INTRA-STATE (CGST+SGST)'}
                  </span>
                  <Badge variant={editingInvoice.status === 'PAID' ? 'success' : editingInvoice.status === 'PARTIAL' ? 'warning' : 'danger'}>
                    {editingInvoice.status}
                  </Badge>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSaveEditInvoice} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">Contractor / Billed Party *</label>
                  <select
                    value={editPartyId}
                    onChange={(e) => setEditPartyId(e.target.value)}
                    required
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                  >
                    {parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.stateCode === '33' ? 'Tamil Nadu' : `State ${p.stateCode}`})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Billing From *</label>
                  <Input
                    type="date"
                    value={editBillingFrom}
                    onChange={(e) => setEditBillingFrom(e.target.value)}
                    required
                    className="h-8 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Billing To *</label>
                  <Input
                    type="date"
                    value={editBillingTo}
                    onChange={(e) => setEditBillingTo(e.target.value)}
                    required
                    className="h-8 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Document Type</label>
                  <select
                    value={editDocType}
                    onChange={(e) => setEditDocType(e.target.value as any)}
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                  >
                    <option value="TAX_INVOICE">Tax Invoice</option>
                    <option value="BILL_OF_SUPPLY">Bill of Supply</option>
                    <option value="ESTIMATE">Proforma / Estimate</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tax Mode</label>
                  <select
                    value={editTaxMode}
                    onChange={(e) => setEditTaxMode(e.target.value as any)}
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                  >
                    <option value="EXCLUSIVE">Exclusive (+ GST added)</option>
                    <option value="INCLUSIVE">Inclusive (GST in price)</option>
                    <option value="EXEMPT">Exempt (0% GST)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Payment Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => {
                      const newStatus = e.target.value as any;
                      setEditStatus(newStatus);
                      if (newStatus === 'PAID') {
                        setEditPaidAmount(editTotals.grandTotal);
                      } else if (newStatus === 'UNPAID') {
                        setEditPaidAmount(0);
                      }
                    }}
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                  >
                    <option value="UNPAID">UNPAID (Pending)</option>
                    <option value="PARTIAL">PARTIAL (Partially Paid)</option>
                    <option value="PAID">PAID (Settled)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Paid Amount (₹)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editPaidAmount}
                    onChange={(e) => {
                      const p = parseFloat(e.target.value) || 0;
                      setEditPaidAmount(p);
                      if (p >= editTotals.grandTotal && editTotals.grandTotal > 0) {
                        setEditStatus('PAID');
                      } else if (p > 0) {
                        setEditStatus('PARTIAL');
                      } else {
                        setEditStatus('UNPAID');
                      }
                    }}
                    className="h-8 text-xs font-mono font-bold text-emerald-700"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="font-semibold text-slate-700 block mb-1">Invoice Notes / Reference</label>
                  <Input
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="e.g. Site: Kaniyur Warehouse, monthly rental schedule"
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              {/* Line Items Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-800">
                    Line Items & Tax Allocation ({editLines.length} items)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addEditLine('RENTAL')}
                      className="h-7 text-[11px] font-semibold text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                    >
                      <Plus className="h-3 w-3 mr-1" /> + Rental Line
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addEditLine('TRANSPORT')}
                      className="h-7 text-[11px] font-semibold text-blue-700 border-blue-300 hover:bg-blue-50"
                    >
                      <Plus className="h-3 w-3 mr-1" /> + Transport
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addEditLine('HAMALI')}
                      className="h-7 text-[11px] font-semibold text-purple-700 border-purple-300 hover:bg-purple-50"
                    >
                      <Plus className="h-3 w-3 mr-1" /> + Hamali
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addEditLine('DAMAGE')}
                      className="h-7 text-[11px] font-semibold text-rose-700 border-rose-300 hover:bg-rose-50"
                    >
                      <Plus className="h-3 w-3 mr-1" /> + Damage/Repair
                    </Button>
                  </div>
                </div>

                <div className="rounded-md border border-slate-200 overflow-x-auto max-h-72">
                  <table className="w-full text-left text-xs min-w-[750px]">
                    <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-700 font-semibold sticky top-0 z-10">
                      <tr>
                        <th className="py-2 px-2 w-28">Section</th>
                        <th className="py-2 px-3">Description & Inventory Item</th>
                        <th className="py-2 px-2 w-16 text-center">Qty</th>
                        <th className="py-2 px-2 w-16 text-center">Days</th>
                        <th className="py-2 px-2 w-24 text-right">Rate (₹)</th>
                        <th className="py-2 px-2 w-24 text-right">Taxable (₹)</th>
                        <th className="py-2 px-2 w-16 text-center">GST %</th>
                        <th className="py-2 px-1 w-10 text-center">Del</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {editLines.map((line, idx) => (
                        <tr key={idx} className="h-10 hover:bg-slate-50/60">
                          <td className="p-1 px-2">
                            <select
                              value={line.section}
                              onChange={(e) => {
                                const newSec = e.target.value as any;
                                updateEditLine(idx, {
                                  section: newSec,
                                  days: newSec === 'RENTAL' ? 30 : 1,
                                  hsnSacCode:
                                    newSec === 'RENTAL' ? '997312' : newSec === 'TRANSPORT' ? '996511' : '998719',
                                });
                              }}
                              className="w-full h-8 rounded border border-input bg-background px-1.5 text-[11px] font-semibold"
                            >
                              <option value="RENTAL">RENTAL</option>
                              <option value="TRANSPORT">TRANSPORT</option>
                              <option value="HAMALI">HAMALI</option>
                              <option value="DAMAGE">DAMAGE</option>
                              <option value="SHORTAGE">SHORTAGE</option>
                              <option value="DEPOSIT_ADJUST">DEPOSIT</option>
                            </select>
                          </td>

                          <td className="p-1 px-2">
                            {line.section === 'RENTAL' ? (
                              <div className="space-y-1">
                                <select
                                  value={line.itemId || ''}
                                  onChange={(e) => {
                                    const selectedItem = equipment.find((eq) => eq.id === e.target.value);
                                    updateEditLine(idx, {
                                      itemId: e.target.value || null,
                                      description: selectedItem ? selectedItem.name : line.description,
                                      rate: selectedItem ? Number(selectedItem.dailyRate) : line.rate,
                                    });
                                  }}
                                  className="w-full h-8 rounded border border-input bg-background px-2 text-xs font-medium"
                                >
                                  <option value="">-- Custom Item Description --</option>
                                  {equipment.map((eq) => (
                                    <option key={eq.id} value={eq.id}>
                                      {eq.name} ({eq.sku}) · ₹{eq.dailyRate}/d
                                    </option>
                                  ))}
                                </select>
                                <Input
                                  value={line.description}
                                  onChange={(e) => updateEditLine(idx, { description: e.target.value })}
                                  placeholder="Item details / SAC 997312"
                                  className="h-6 text-[11px] text-slate-600 bg-slate-50/50"
                                />
                              </div>
                            ) : (
                              <Input
                                value={line.description}
                                onChange={(e) => updateEditLine(idx, { description: e.target.value })}
                                placeholder="Service description"
                                className="h-8 text-xs font-medium"
                              />
                            )}
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              min="1"
                              value={line.qty}
                              onChange={(e) => updateEditLine(idx, { qty: Number(e.target.value) || 0 })}
                              className="h-8 text-xs font-mono font-bold text-center"
                            />
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              min="1"
                              disabled={line.section !== 'RENTAL'}
                              value={line.days}
                              onChange={(e) => updateEditLine(idx, { days: Number(e.target.value) || 0 })}
                              className="h-8 text-xs font-mono text-center disabled:opacity-50"
                            />
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              step="0.01"
                              value={line.rate}
                              onChange={(e) => updateEditLine(idx, { rate: parseFloat(e.target.value) || 0 })}
                              className="h-8 text-xs font-mono text-right font-medium"
                            />
                          </td>

                          <td className="p-1 px-1">
                            <Input
                              type="number"
                              step="0.01"
                              value={line.taxableAmount}
                              onChange={(e) => updateEditLine(idx, { taxableAmount: parseFloat(e.target.value) || 0 })}
                              className="h-8 text-xs font-mono text-right font-bold text-slate-800"
                            />
                          </td>

                          <td className="p-1 px-1">
                            <select
                              value={line.appliedGstPct}
                              onChange={(e) => updateEditLine(idx, { appliedGstPct: Number(e.target.value) })}
                              className="w-full h-8 rounded border border-input bg-background px-1 text-center font-mono text-xs font-semibold"
                            >
                              <option value="18">18%</option>
                              <option value="12">12%</option>
                              <option value="5">5%</option>
                              <option value="28">28%</option>
                              <option value="0">0%</option>
                            </select>
                          </td>

                          <td className="p-1 px-1 text-center">
                            <button
                              type="button"
                              onClick={() => removeEditLine(idx)}
                              disabled={editLines.length <= 1}
                              className="p-1.5 hover:bg-rose-100 rounded text-rose-600 disabled:opacity-30 disabled:pointer-events-none"
                              title="Delete Line"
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

              {/* Tax & Grand Total Summary */}
              <div className="bg-slate-900 text-white p-3.5 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs">
                <div className="flex flex-wrap items-center gap-4 text-slate-300 text-[11px]">
                  <span>Subtotal: <strong className="text-white">₹{editTotals.subtotal.toFixed(2)}</strong></span>
                  {editIsInterState ? (
                    <span>IGST (18%): <strong className="text-amber-400">₹{editTotals.igst.toFixed(2)}</strong></span>
                  ) : (
                    <>
                      <span>CGST (9%): <strong className="text-amber-400">₹{editTotals.cgst.toFixed(2)}</strong></span>
                      <span>SGST (9%): <strong className="text-amber-400">₹{editTotals.sgst.toFixed(2)}</strong></span>
                    </>
                  )}
                  <span>Round Off: <strong className="text-slate-400">₹{editTotals.roundOff.toFixed(2)}</strong></span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-slate-400 uppercase text-[10px] tracking-wider">Grand Total:</span>
                  <span className="text-lg font-black text-emerald-400">
                    ₹{editTotals.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <DialogFooter className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingInvoice(null)}
                  disabled={isSavingEdit}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingEdit}
                  className="bg-blue-600 text-white hover:bg-blue-700 font-semibold"
                >
                  {isSavingEdit ? 'Re-Posting Ledger...' : 'Save & Update Invoice (Auto-Balance Journal)'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Record Payment & Change Status Modal */}
      {paymentInvoice && (
        <Dialog open={!!paymentInvoice} onOpenChange={() => setPaymentInvoice(null)}>
          <DialogContent className="max-w-md bg-white p-5">
            <DialogHeader>
              <div className="flex items-center justify-between pr-6">
                <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-emerald-600" />
                  Record Payment & Change Status
                </DialogTitle>
                <span className="font-mono text-xs font-bold text-slate-500">
                  {paymentInvoice.invoiceNo}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Update payment settlement for <strong>{paymentInvoice.party?.name}</strong>. Generates balanced double-entry General Ledger receipt vouchers automatically.
              </p>
            </DialogHeader>

            <form onSubmit={handleSavePaymentStatus} className="space-y-4 text-xs mt-1">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-3 gap-2 text-center font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 block">Grand Total</span>
                  <strong className="text-slate-900 text-xs">{formatCurrency(paymentInvoice.grandTotal)}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Already Paid</span>
                  <strong className="text-emerald-700 text-xs">{formatCurrency(paymentInvoice.paidAmount)}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Balance Due</span>
                  <strong className="text-rose-700 text-xs">
                    {formatCurrency(Math.max(0, paymentInvoice.grandTotal - paymentInvoice.paidAmount))}
                  </strong>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-800 block mb-1">Set Payment Status *</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['PAID', 'PARTIAL', 'UNPAID'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setPayStatus(s);
                        const bal = Math.max(0, paymentInvoice.grandTotal - paymentInvoice.paidAmount);
                        if (s === 'PAID') {
                          setPayAmount(bal > 0 ? bal : paymentInvoice.grandTotal);
                        } else if (s === 'UNPAID') {
                          setPayAmount(0);
                        } else if (s === 'PARTIAL') {
                          setPayAmount(bal > 0 ? Math.round(bal / 2) : Math.round(paymentInvoice.grandTotal / 2));
                        }
                      }}
                      className={`py-2 px-3 rounded-md font-bold text-xs border transition-all ${
                        payStatus === s
                          ? s === 'PAID'
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                            : s === 'PARTIAL'
                            ? 'bg-amber-600 border-amber-600 text-white shadow-xs'
                            : 'bg-rose-600 border-rose-600 text-white shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {s === 'PAID' ? '✓ PAID' : s === 'PARTIAL' ? '⚡ PARTIAL' : '✗ UNPAID'}
                    </button>
                  ))}
                </div>
              </div>

              {payStatus !== 'UNPAID' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Payment Mode *</label>
                      <select
                        value={payMode}
                        onChange={(e) => setPayMode(e.target.value as any)}
                        required
                        className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold"
                      >
                        <option value="UPI">Bharat UPI (GPay / PhonePe / Paytm)</option>
                        <option value="NEFT_RTGS">Bank Transfer (NEFT / RTGS)</option>
                        <option value="CASH">Cash Counter (Yard)</option>
                        <option value="CHEQUE">Bank Cheque</option>
                        <option value="DEPOSIT_ADJUST">Offset Caution Deposit</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Amount to Record (₹) *</label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={payAmount}
                        onChange={(e) => setPayAmount(parseFloat(e.target.value) || 0)}
                        required
                        className="h-8 text-xs font-mono font-bold text-emerald-700 text-right"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Settlement Date *</label>
                      <Input
                        type="date"
                        value={payDate}
                        onChange={(e) => setPayDate(e.target.value)}
                        required
                        className="h-8 text-xs font-mono"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">UTR / Ref / Cheque No.</label>
                      <Input
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        placeholder="e.g. UPI Ref / NEFT UTR"
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Remarks / Note (Optional)</label>
                    <Input
                      value={payNotes}
                      onChange={(e) => setPayNotes(e.target.value)}
                      placeholder="e.g. Cleared via PhonePe by site supervisor"
                      className="h-8 text-xs"
                    />
                  </div>
                </>
              )}

              {payStatus === 'UNPAID' && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-900 text-xs">
                  ⚠️ This will mark the invoice as <strong>UNPAID</strong>, reset paid amount to ₹0, and reverse any linked receipt vouchers.
                </div>
              )}

              <DialogFooter className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <Button type="button" variant="outline" size="sm" onClick={() => setPaymentInvoice(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingPayment}
                  className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold"
                >
                  {isSavingPayment ? 'Updating Ledger...' : 'Confirm & Save Payment Status'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
