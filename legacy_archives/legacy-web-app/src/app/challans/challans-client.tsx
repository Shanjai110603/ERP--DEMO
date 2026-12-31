'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Truck,
  Plus,
  Search,
  ArrowRightLeft,
  RotateCcw,
  Printer,
  Share2,
  Trash2,
  ChevronDown,
  Calendar,
  CheckCircle2,
  PenTool,
  X,
  Ban,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate, formatCurrency, formatQty } from '@/lib/utils';
import {
  createOutwardChallanAction,
  createInwardReturnAction,
  createSiteTransferAction,
  signChallanAction,
  voidChallanAction,
} from '@/actions/challans';
import { SignaturePad, SignatureData } from '@/components/ui/signature-pad';
import { PrintPageStyle } from '@/components/ui/print-page-style';

interface ChallanClientProps {
  challans: any[];
  parties: any[];
  equipment: any[];
  kits: any[];
  company: any;
  activeBatches?: any[];
  quotations?: any[];
}

export function ChallansClient({
  challans = [],
  parties = [],
  equipment = [],
  kits = [],
  company = {},
  activeBatches = [],
  quotations = [],
}: ChallanClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const actionParam = searchParams.get('action');
  const quoteIdParam = searchParams.get('quoteId');

  const [activeTab, setActiveTab] = React.useState<'ALL' | 'OUTWARD' | 'INWARD' | 'SITE_TRANSFER'>('ALL');
  const [search, setSearch] = React.useState('');
  const [outwardModalOpen, setOutwardModalOpen] = React.useState(false);
  const [inwardModalOpen, setInwardModalOpen] = React.useState(false);
  const [transferModalOpen, setTransferModalOpen] = React.useState(false);
  const [printChallan, setPrintChallan] = React.useState<any | null>(null);
  const [printMode, setPrintMode] = React.useState<'A4' | 'THERMAL'>('A4');
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  // Digital Signature States
  const [outwardSignature, setOutwardSignature] = React.useState<SignatureData | null>(null);
  const [inwardSignature, setInwardSignature] = React.useState<SignatureData | null>(null);
  const [signingChallan, setSigningChallan] = React.useState<any | null>(null);
  const [quickSignature, setQuickSignature] = React.useState<SignatureData | null>(null);

  // Void Challan States
  const [voidingChallan, setVoidingChallan] = React.useState<any | null>(null);
  const [voidReason, setVoidReason] = React.useState('');
  const [isVoiding, setIsVoiding] = React.useState(false);

  const handleConfirmVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidingChallan || !voidReason.trim()) return;
    setIsVoiding(true);
    setFeedbackMsg(null);
    setFeedbackError(null);
    const res = await voidChallanAction({
      challanId: voidingChallan.id,
      reason: voidReason.trim(),
    });
    setIsVoiding(false);
    if (res.success) {
      setFeedbackMsg(`Delivery Challan ${voidingChallan.dcNumber} successfully voided and yard stock restored!`);
      setVoidingChallan(null);
      setVoidReason('');
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to void challan.');
    }
  };

  // Outward Form State
  const [outwardPartyId, setOutwardPartyId] = React.useState(parties[0]?.id || '');
  const [outwardSiteId, setOutwardSiteId] = React.useState(parties[0]?.sites?.[0]?.id || '');
  const [outwardLines, setOutwardLines] = React.useState<{ itemId: string; qty: number; rate: number }[]>([
    { itemId: equipment[0]?.id || '', qty: 50, rate: equipment[0]?.dailyRate || 0 },
  ]);

  // Auto-open modal if ?action=new-outward or ?quoteId=xyz
  React.useEffect(() => {
    if (actionParam === 'new-outward') {
      setOutwardModalOpen(true);
    }
    if (quoteIdParam && quotations.length > 0) {
      const quote = quotations.find((q) => q.id === quoteIdParam);
      if (quote) {
        setOutwardPartyId(quote.partyId);
        const party = parties.find((p) => p.id === quote.partyId);
        if (party && party.sites.length > 0) {
          setOutwardSiteId(party.sites[0].id);
        }
        if (quote.lines.length > 0) {
          setOutwardLines(
            quote.lines.map((l: any) => ({
              itemId: l.itemId,
              qty: l.qty,
              rate: l.agreedDailyRate,
            }))
          );
        }
        setOutwardModalOpen(true);
        setFeedbackMsg(`Pre-loaded Rate Quotation ${quote.quoteNumber} for dispatch!`);
      }
    }
  }, [actionParam, quoteIdParam, quotations, parties]);

  // Inward Form State
  const [inwardPartyId, setInwardPartyId] = React.useState('');
  const [inwardSiteId, setInwardSiteId] = React.useState('');
  const [inwardLines, setInwardLines] = React.useState<
    { itemId: string; qtyGood: number; qtyDamaged: number; qtyLost: number; repairFee: number; shortageFee: number }[]
  >([
    { itemId: equipment[0]?.id || '', qtyGood: 30, qtyDamaged: 15, qtyLost: 5, repairFee: 120, shortageFee: 550 },
  ]);

  // Site Transfer Form State
  const [transferPartyId, setTransferPartyId] = React.useState('');
  const [transferFromSiteId, setTransferFromSiteId] = React.useState('');
  const [transferToSiteId, setTransferToSiteId] = React.useState('');
  const [transferLines, setTransferLines] = React.useState<{ itemId: string; qty: number }[]>([
    { itemId: equipment[0]?.id || '', qty: 10 },
  ]);

  // Sites of selected party
  const selectedOutwardParty = parties.find((p) => p.id === outwardPartyId);
  const selectedInwardParty = parties.find((p) => p.id === inwardPartyId);
  const selectedTransferParty = parties.find((p) => p.id === transferPartyId);

  const relevantBatches = React.useMemo(() => {
    if (!activeBatches || !inwardPartyId) return [];
    return activeBatches.filter((b) => b.partyId === inwardPartyId && (!inwardSiteId || b.siteId === inwardSiteId));
  }, [activeBatches, inwardPartyId, inwardSiteId]);

  const handleAutoLoadSiteHoldings = () => {
    if (relevantBatches.length === 0) {
      setFeedbackError('No active site equipment holdings found for the selected contractor and site.');
      return;
    }
    const map: Record<string, number> = {};
    for (const b of relevantBatches) {
      map[b.itemId] = (map[b.itemId] || 0) + b.qtyRemaining;
    }
    const lines = Object.entries(map).map(([itemId, qty]) => {
      const eq = equipment.find((e) => e.id === itemId);
      return {
        itemId,
        qtyGood: qty,
        qtyDamaged: 0,
        qtyLost: 0,
        repairFee: eq?.defaultRepairFee || 0,
        shortageFee: eq?.replacementCost || 0,
      };
    });
    setInwardLines(lines);
    setFeedbackMsg(`Auto-loaded ${lines.length} equipment items currently on hire at this site.`);
  };

  const filteredChallans = React.useMemo(() => {
    return challans.filter((c) => {
      const matchType = activeTab === 'ALL' || c.type === activeTab;
      const matchSearch =
        c.dcNumber.toLowerCase().includes(search.toLowerCase()) ||
        c.party?.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.vehicleNo && c.vehicleNo.toLowerCase().includes(search.toLowerCase()));
      return matchType && matchSearch;
    });
  }, [challans, activeTab, search]);

  const handleAddOutwardLine = () => {
    setOutwardLines([...outwardLines, { itemId: equipment[0]?.id || '', qty: 10, rate: equipment[0]?.dailyRate || 0 }]);
  };

  const handleAddInwardLine = () => {
    setInwardLines([
      ...inwardLines,
      { itemId: equipment[0]?.id || '', qtyGood: 10, qtyDamaged: 0, qtyLost: 0, repairFee: 0, shortageFee: 0 },
    ]);
  };

  const handleKitExpand = (kitId: string) => {
    const kit = kits.find((k) => k.id === kitId);
    if (!kit) return;
    const newLines = kit.lines.map((l: any) => ({
      itemId: l.itemId,
      qty: l.defaultQty,
      rate: l.item?.dailyRate || 0,
    }));
    setOutwardLines([...outwardLines, ...newLines]);
  };

  const handleOutwardSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);

    const res = await createOutwardChallanAction({
      partyId: outwardPartyId,
      toSiteId: outwardSiteId,
      challanDate: formData.get('challanDate') as string,
      vehicleNo: formData.get('vehicleNo') as string,
      driverName: formData.get('driverName') as string,
      driverPhone: formData.get('driverPhone') as string,
      transportFee: Number(formData.get('transportFee') || 0),
      hamaliFee: Number(formData.get('hamaliFee') || 0),
      receiverSignature: outwardSignature?.signatureDataUrl || null,
      receiverName: outwardSignature?.signerName || (formData.get('driverName') as string) || null,
      receiverPhone: outwardSignature?.signerPhone || (formData.get('driverPhone') as string) || null,
      notes: formData.get('notes') as string,
      items: outwardLines.filter((l) => l.qty > 0),
    });

    if (res.success) {
      setFeedbackMsg(`Successfully dispatched Outward Challan ${res.challan?.dcNumber}!`);
      setOutwardSignature(null);
      setOutwardModalOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to dispatch outward challan');
    }
  };

  const handleInwardSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);

    const res = await createInwardReturnAction({
      partyId: inwardPartyId,
      fromSiteId: inwardSiteId,
      challanDate: formData.get('challanDate') as string,
      vehicleNo: formData.get('vehicleNo') as string,
      driverName: formData.get('driverName') as string,
      driverPhone: formData.get('driverPhone') as string,
      receiverSignature: inwardSignature?.signatureDataUrl || null,
      receiverName: inwardSignature?.signerName || (formData.get('driverName') as string) || null,
      receiverPhone: inwardSignature?.signerPhone || (formData.get('driverPhone') as string) || null,
      notes: formData.get('notes') as string,
      lines: inwardLines.map((l) => ({
        itemId: l.itemId,
        qtyGood: Number(l.qtyGood),
        qtyDamaged: Number(l.qtyDamaged),
        qtyLost: Number(l.qtyLost),
        appliedRepairFee: Number(l.repairFee),
        appliedShortageFee: Number(l.shortageFee),
      })),
    });

    if (res.success) {
      setFeedbackMsg(`Inward Return Challan ${res.challan?.dcNumber} processed with FIFO batch splitting!`);
      setInwardSignature(null);
      setInwardModalOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to process return');
    }
  };

  const handleAddTransferLine = () => {
    setTransferLines([...transferLines, { itemId: equipment[0]?.id || '', qty: 10 }]);
  };

  const handleTransferSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    if (!transferPartyId) {
      setFeedbackError('Please select a contractor for the site transfer');
      return;
    }
    if (!transferFromSiteId || !transferToSiteId) {
      setFeedbackError('Please select both source and destination sites');
      return;
    }
    if (transferFromSiteId === transferToSiteId) {
      setFeedbackError('Source site and destination site cannot be identical');
      return;
    }
    const formData = new FormData(e.currentTarget);
    const validLines = transferLines.filter((l) => l.qty > 0);
    if (validLines.length === 0) {
      setFeedbackError('Please add at least one equipment item to transfer');
      return;
    }

    const res = await createSiteTransferAction({
      partyId: transferPartyId,
      fromSiteId: transferFromSiteId,
      toSiteId: transferToSiteId,
      challanDate: formData.get('challanDate') as string,
      vehicleNo: (formData.get('vehicleNo') as string) || null,
      driverName: (formData.get('driverName') as string) || null,
      transportFee: Number(formData.get('transportFee') || 0),
      lines: validLines,
    });

    if (res.success) {
      setFeedbackMsg(`Site-to-Site Transfer Challan ${res.challan?.dcNumber} created!`);
      setTransferModalOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to process site transfer');
    }
  };


  const getWhatsAppShareUrl = (challan: any) => {
    const linesSummary = challan.lines
      .map(
        (l: any) =>
          `• ${l.item?.name}: ${challan.type === 'OUTWARD' ? l.qtyGood : `${l.qtyGood} Good, ${l.qtyDamaged} Damaged, ${l.qtyLost} Lost`} ${l.item?.unit}`
      )
      .join('%0A');

    const signAck = challan.receiverSignature
      ? `%0A*Driver Sign-Off:* ✓ Acknowledged by ${challan.receiverName || challan.driverName || 'Receiver'}`
      : '';

    const text = `*${company.companyName}*%0A*DELIVERY CHALLAN:* ${challan.dcNumber}%0A*Type:* ${challan.type}%0A*Date:* ${formatDate(challan.challanDate)}%0A*Party:* ${challan.party?.name}%0A*Vehicle:* ${challan.vehicleNo || 'N/A'}${signAck}%0A%0A*Items Dispatched/Received:*%0A${linesSummary}%0A%0A_Generated via ERP Demo Model (Rule 55 Compliant)_`;
    const phone = challan.party?.phone ? challan.party.phone.replace(/[^0-9]/g, '') : '';
    return `https://wa.me/${phone}?text=${text}`;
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

      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Delivery Challans & Gate Pass</h2>
          <p className="text-xs text-slate-500">
            Outward site dispatch, partial returns (Good/Damaged/Lost), and site-to-site equipment transfers
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => setOutwardModalOpen(true)}
            className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold shadow-xs"
          >
            <Truck className="mr-1.5 h-3.5 w-3.5" />
            + Outward DC (Alt+C)
          </Button>

          <Button
            onClick={() => setInwardModalOpen(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold shadow-xs"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            + Partial Return
          </Button>

          <Button
            onClick={() => setTransferModalOpen(true)}
            variant="outline"
            className="border-slate-300 text-slate-800 hover:bg-slate-100 text-xs font-semibold shadow-xs"
          >
            <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5 text-blue-600" />
            + Site Transfer
          </Button>
        </div>
      </div>

      {/* Filters & Tabs */}
      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs">
              {(['ALL', 'OUTWARD', 'INWARD', 'SITE_TRANSFER'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    activeTab === t ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'ALL' ? 'All Challans' : t}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              placeholder="Search by DC#, contractor, vehicle..."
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
                  <th className="py-2.5 px-4">DC Number</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-4">Contractor & Site</th>
                  <th className="py-2.5 px-3">Vehicle / Driver</th>
                  <th className="py-2.5 px-3 text-right">Items Dispatched</th>
                  <th className="py-2.5 px-4 text-right">Print / WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredChallans.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-400">
                      No challans recorded matching filter.
                    </td>
                  </tr>
                ) : (
                  filteredChallans.map((c) => {
                    const totalQty = c.lines.reduce(
                      (acc: number, l: any) => acc + (c.type === 'OUTWARD' ? l.qtyGood : l.qtyGood + l.qtyDamaged + l.qtyLost),
                      0
                    );

                    return (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors h-11">
                        <td className="py-2 px-4 font-mono font-bold text-slate-900">
                          <div className="flex items-center gap-1.5">
                            <span className={c.status === 'VOID' ? 'line-through text-slate-400' : ''}>{c.dcNumber}</span>
                            {c.status === 'VOID' && (
                              <Badge variant="danger" className="text-[9px] px-1.5 py-0 bg-rose-600 text-white font-bold">
                                VOID
                              </Badge>
                            )}
                          </div>
                        </td>

                        <td className="py-2 px-3">
                          {c.type === 'OUTWARD' && (
                            <Badge variant="info" className="text-[10px] py-0 px-2">OUTWARD</Badge>
                          )}
                          {c.type === 'INWARD' && (
                            <Badge variant="success" className="text-[10px] py-0 px-2">INWARD</Badge>
                          )}
                          {c.type === 'SITE_TRANSFER' && (
                            <Badge variant="warning" className="text-[10px] py-0 px-2">TRANSFER</Badge>
                          )}
                        </td>

                        <td className="py-2 px-3 font-mono text-slate-600">
                          {formatDate(c.challanDate)}
                        </td>

                        <td className="py-2 px-4">
                          <span className="font-semibold text-slate-900 block truncate max-w-[200px]">
                            {c.party?.name}
                          </span>
                          <span className="text-[10px] text-slate-500 block truncate max-w-[200px]">
                            {c.toSite?.siteName || c.fromSite?.siteName || 'Yard'}
                          </span>
                        </td>

                        <td className="py-2 px-3 font-mono text-slate-600">
                          <span>{c.vehicleNo || 'Self Carriage'}</span>
                          {c.driverName && <span className="block text-[10px] text-slate-400">{c.driverName}</span>}
                          {c.receiverSignature ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-semibold font-sans mt-0.5">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Signed
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSigningChallan(c)}
                              className="inline-flex items-center gap-1 text-[10px] text-blue-600 hover:text-blue-800 font-semibold font-sans mt-0.5 hover:underline"
                              title="Capture Driver Signature at Gate"
                            >
                              <PenTool className="h-3 w-3" /> Sign Gate Pass
                            </button>
                          )}
                        </td>

                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                          {totalQty} units ({c.lines.length} items)
                        </td>

                        <td className="py-2 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                window.open(`/print/challan/${c.id}`, '_blank');
                              }}
                              className="h-7 px-2 text-[10px] border-slate-300 text-slate-800 hover:bg-slate-50 font-semibold"
                              title="Open Full Print Window"
                            >
                              <ExternalLink className="h-3 w-3 mr-1 text-slate-600" /> Print
                            </Button>

                            <a
                              href={getWhatsAppShareUrl(c)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center h-7 px-2 text-[10px] rounded-md font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              title="Share Challan on WhatsApp"
                            >
                              <Share2 className="h-3 w-3 mr-1" /> WA
                            </a>

                            {c.status !== 'VOID' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setVoidingChallan(c);
                                  setVoidReason('');
                                }}
                                className="h-7 px-2 text-[10px] text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                                title="Void Delivery Challan & Revert Stock"
                              >
                                <Ban className="h-3 w-3 mr-1" /> Void
                              </Button>
                            )}
                          </div>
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

      {/* Outward Dispatch Modal */}
      <Dialog open={outwardModalOpen} onOpenChange={setOutwardModalOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Truck className="h-5 w-5 text-emerald-600" />
              New Outward Dispatch Challan (Gate Pass)
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleOutwardSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contractor / Party *</label>
                <select
                  value={outwardPartyId}
                  onChange={(e) => {
                    setOutwardPartyId(e.target.value);
                    const party = parties.find((p) => p.id === e.target.value);
                    if (party && party.sites.length > 0) {
                      setOutwardSiteId(party.sites[0].id);
                    }
                  }}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Select Contractor...</option>
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.stateCode === '33' ? 'TN' : 'KL'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Delivery Site *</label>
                <select
                  value={outwardSiteId}
                  onChange={(e) => setOutwardSiteId(e.target.value)}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Select Destination Site...</option>
                  {selectedOutwardParty?.sites.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.siteName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Challan Date *</label>
                <Input
                  name="challanDate"
                  type="date"
                  defaultValue={new Date().toISOString().split('T')[0]}
                  required
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Vehicle No</label>
                <Input name="vehicleNo" placeholder="e.g. TN 38 BX 4490" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Driver Name</label>
                <Input name="driverName" placeholder="Driver name" className="h-8 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Transport Fee (₹)</label>
                <Input name="transportFee" type="number" step="0.01" defaultValue="0" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Hamali / Labor (₹)</label>
                <Input name="hamaliFee" type="number" step="0.01" defaultValue="0" className="h-8 text-xs font-mono" />
              </div>
            </div>

            {/* Quick Kit Inserter */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <span className="font-semibold text-slate-600 text-[11px]">Quick Add Shuttering Kit:</span>
              {kits.map((kit) => (
                <button
                  key={kit.id}
                  type="button"
                  onClick={() => handleKitExpand(kit.id)}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-semibold transition-colors"
                >
                  + {kit.name}
                </button>
              ))}
            </div>

            {/* Line Items Grid with Keyboard Navigation */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                  Equipment Dispatch Items Grid
                </span>
                <Button type="button" variant="outline" size="sm" onClick={handleAddOutwardLine} className="h-7 text-xs">
                  <Plus className="h-3 w-3 mr-1" /> Add Item Row
                </Button>
              </div>

              <div className="rounded-md border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Equipment Item</th>
                      <th className="py-2 px-3 w-28 text-center">Yard Stock</th>
                      <th className="py-2 px-3 w-32">Dispatch Qty *</th>
                      <th className="py-2 px-3 w-32 text-right">Agreed Rate (₹)</th>
                      <th className="py-2 px-2 w-12 text-center">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {outwardLines.map((row, idx) => {
                      const selectedItem = equipment.find((e) => e.id === row.itemId);

                      return (
                        <tr key={idx} className="h-10">
                          <td className="p-1 px-2">
                            <select
                              value={row.itemId}
                              onChange={(e) => {
                                const newLines = [...outwardLines];
                                const itm = equipment.find((eq) => eq.id === e.target.value);
                                newLines[idx]!.itemId = e.target.value;
                                if (itm) newLines[idx]!.rate = itm.dailyRate;
                                setOutwardLines(newLines);
                              }}
                              className="w-full h-8 rounded border border-input bg-background px-2 text-xs"
                            >
                              {equipment.map((eq) => (
                                <option key={eq.id} value={eq.id}>
                                  {eq.name} ({eq.sku}) - {eq.yardAvailable} avail
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="p-1 px-3 text-center font-mono">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                                (selectedItem?.yardAvailable || 0) < row.qty
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-emerald-50 text-emerald-800'
                              }`}
                            >
                              {selectedItem?.yardAvailable || 0} {selectedItem?.unit}
                            </span>
                          </td>

                          <td className="p-1 px-2">
                            <Input
                              type="number"
                              min="1"
                              value={row.qty}
                              onChange={(e) => {
                                const newLines = [...outwardLines];
                                newLines[idx]!.qty = parseInt(e.target.value, 10) || 0;
                                setOutwardLines(newLines);
                              }}
                              className="h-8 text-xs font-mono font-bold"
                            />
                          </td>

                          <td className="p-1 px-2 text-right">
                            <Input
                              type="number"
                              step="0.01"
                              value={row.rate}
                              onChange={(e) => {
                                const newLines = [...outwardLines];
                                newLines[idx]!.rate = parseFloat(e.target.value) || 0;
                                setOutwardLines(newLines);
                              }}
                              className="h-8 text-xs font-mono text-right"
                            />
                          </td>

                          <td className="p-1 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                if (outwardLines.length === 1) {
                                  setOutwardLines([{ itemId: equipment[0]?.id || '', qty: 1, rate: equipment[0]?.dailyRate || 0 }]);
                                } else {
                                  setOutwardLines(outwardLines.filter((_, i) => i !== idx));
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                              title="Remove item"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Notes / Instructions</label>
              <Input name="notes" placeholder="e.g. Return expected after 2nd floor slab curing" className="h-8 text-xs" />
            </div>

            {/* Rule 55 Driver Touch Signature Pad */}
            <SignaturePad
              title="Transporter / Driver Sign-Off (Rule 55)"
              subtitle="Lorry driver or site representative signature acknowledging materials count"
              onSignatureChange={setOutwardSignature}
            />

            <DialogFooter className="pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setOutwardModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">
                Submit & Dispatch Gate Pass
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Partial Inward Return Modal (Good / Damaged / Lost) */}
      <Dialog open={inwardModalOpen} onOpenChange={setInwardModalOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-blue-600" />
              Partial Inward Return & Condition Grading (Good / Damaged / Lost)
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleInwardSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contractor *</label>
                <select
                  value={inwardPartyId}
                  onChange={(e) => {
                    setInwardPartyId(e.target.value);
                    const party = parties.find((p) => p.id === e.target.value);
                    if (party && party.sites.length > 0) {
                      setInwardSiteId(party.sites[0].id);
                    }
                  }}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Select Contractor...</option>
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Returning Site *</label>
                <select
                  value={inwardSiteId}
                  onChange={(e) => setInwardSiteId(e.target.value)}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Select Site...</option>
                  {selectedInwardParty?.sites.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.siteName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Return Date *</label>
                <Input
                  name="challanDate"
                  type="date"
                  defaultValue={new Date().toISOString().split('T')[0]}
                  required
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            {/* Inward Items Grid */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                  Stock Condition Grading Grid
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAutoLoadSiteHoldings}
                    disabled={!inwardPartyId || !inwardSiteId}
                    className="h-7 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border-blue-200"
                    title="Automatically populate items currently out at this site"
                  >
                    <RotateCcw className="h-3 w-3 mr-1 text-blue-600" />
                    Auto-Load Site Holdings ({relevantBatches.length})
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddInwardLine} className="h-7 text-xs">
                    <Plus className="h-3 w-3 mr-1" /> Add Return Row
                  </Button>
                </div>
              </div>

              <div className="rounded-md border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Equipment Item</th>
                      <th className="py-2 px-2 w-20 text-center text-emerald-700">Good Qty</th>
                      <th className="py-2 px-2 w-20 text-center text-amber-700">Damaged</th>
                      <th className="py-2 px-2 w-20 text-center text-rose-700">Lost/Short</th>
                      <th className="py-2 px-2 w-24 text-right">Repair Fee (₹)</th>
                      <th className="py-2 px-2 w-24 text-right">Shortage Fee (₹)</th>
                      <th className="py-2 px-1 w-10 text-center">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inwardLines.map((row, idx) => (
                      <tr key={idx} className="h-10">
                        <td className="p-1 px-2">
                          <select
                            value={row.itemId}
                            onChange={(e) => {
                              const newLines = [...inwardLines];
                              newLines[idx]!.itemId = e.target.value;
                              setInwardLines(newLines);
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
                            min="0"
                            value={row.qtyGood}
                            onChange={(e) => {
                              const newLines = [...inwardLines];
                              newLines[idx]!.qtyGood = parseInt(e.target.value, 10) || 0;
                              setInwardLines(newLines);
                            }}
                            className="h-8 text-xs font-mono font-bold text-center border-emerald-300 bg-emerald-50/40"
                          />
                        </td>

                        <td className="p-1 px-1">
                          <Input
                            type="number"
                            min="0"
                            value={row.qtyDamaged}
                            onChange={(e) => {
                              const newLines = [...inwardLines];
                              newLines[idx]!.qtyDamaged = parseInt(e.target.value, 10) || 0;
                              setInwardLines(newLines);
                            }}
                            className="h-8 text-xs font-mono font-bold text-center border-amber-300 bg-amber-50/40"
                          />
                        </td>

                        <td className="p-1 px-1">
                          <Input
                            type="number"
                            min="0"
                            value={row.qtyLost}
                            onChange={(e) => {
                              const newLines = [...inwardLines];
                              newLines[idx]!.qtyLost = parseInt(e.target.value, 10) || 0;
                              setInwardLines(newLines);
                            }}
                            className="h-8 text-xs font-mono font-bold text-center border-rose-300 bg-rose-50/40"
                          />
                        </td>

                        <td className="p-1 px-1">
                          <Input
                            type="number"
                            step="0.01"
                            value={row.repairFee}
                            onChange={(e) => {
                              const newLines = [...inwardLines];
                              newLines[idx]!.repairFee = parseFloat(e.target.value) || 0;
                              setInwardLines(newLines);
                            }}
                            className="h-8 text-xs font-mono text-right"
                          />
                        </td>

                        <td className="p-1 px-1">
                          <Input
                            type="number"
                            step="0.01"
                            value={row.shortageFee}
                            onChange={(e) => {
                              const newLines = [...inwardLines];
                              newLines[idx]!.shortageFee = parseFloat(e.target.value) || 0;
                              setInwardLines(newLines);
                            }}
                            className="h-8 text-xs font-mono text-right"
                          />
                        </td>

                        <td className="p-1 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (inwardLines.length === 1) {
                                setInwardLines([{ itemId: equipment[0]?.id || '', qtyGood: 0, qtyDamaged: 0, qtyLost: 0, repairFee: 0, shortageFee: 0 }]);
                              } else {
                                setInwardLines(inwardLines.filter((_, i) => i !== idx));
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Remove item"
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

            {/* Inward Condition Grading Sign-Off Pad */}
            <SignaturePad
              title="Condition Grading Receiver Sign-Off (Rule 55)"
              subtitle="Driver or site supervisor signature acknowledging Good, Damaged, and Lost counts"
              onSignatureChange={setInwardSignature}
            />

            <DialogFooter className="pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setInwardModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-blue-600 text-white hover:bg-blue-700 font-semibold">
                Submit Return & Split FIFO Batches
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Site-to-Site Transfer Modal */}
      <Dialog open={transferModalOpen} onOpenChange={setTransferModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-amber-600" />
              Site-to-Site Equipment Transfer (Gate Pass)
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleTransferSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contractor *</label>
                <select
                  value={transferPartyId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setTransferPartyId(pid);
                    const party = parties.find((p) => p.id === pid);
                    if (party && party.sites.length > 1) {
                      setTransferFromSiteId(party.sites[0].id);
                      setTransferToSiteId(party.sites[1].id);
                    } else if (party && party.sites.length === 1) {
                      setTransferFromSiteId(party.sites[0].id);
                      setTransferToSiteId('');
                    }
                  }}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Select Contractor...</option>
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Source Site (From) *</label>
                <select
                  value={transferFromSiteId}
                  onChange={(e) => setTransferFromSiteId(e.target.value)}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Select Origin Site...</option>
                  {selectedTransferParty?.sites.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.siteName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Destination Site (To) *</label>
                <select
                  value={transferToSiteId}
                  onChange={(e) => setTransferToSiteId(e.target.value)}
                  required
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Select Destination Site...</option>
                  {selectedTransferParty?.sites
                    .filter((s: any) => s.id !== transferFromSiteId)
                    .map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.siteName}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Transfer Date *</label>
                <Input
                  name="challanDate"
                  type="date"
                  defaultValue={new Date().toISOString().split('T')[0]}
                  required
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Vehicle No</label>
                <Input name="vehicleNo" placeholder="TN 38 AB 1234" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Driver Name</label>
                <Input name="driverName" placeholder="Driver name" className="h-8 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Transport Fee (₹)</label>
                <Input name="transportFee" type="number" step="0.01" defaultValue="0" className="h-8 text-xs font-mono" />
              </div>
            </div>

            {/* Transfer Items Grid */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                  Equipment To Transfer
                </span>
                <Button type="button" variant="outline" size="sm" onClick={handleAddTransferLine} className="h-7 text-xs">
                  <Plus className="h-3 w-3 mr-1" /> Add Transfer Item
                </Button>
              </div>

              <div className="rounded-md border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Equipment Item</th>
                      <th className="py-2 px-3 w-32 text-right">Transfer Qty</th>
                      <th className="py-2 px-2 w-12 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transferLines.map((row, idx) => (
                      <tr key={idx} className="h-10">
                        <td className="p-1 px-3">
                          <select
                            value={row.itemId}
                            onChange={(e) => {
                              const updated = [...transferLines];
                              updated[idx]!.itemId = e.target.value;
                              setTransferLines(updated);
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
                        <td className="p-1 px-3">
                          <Input
                            type="number"
                            min="1"
                            value={row.qty}
                            onChange={(e) => {
                              const updated = [...transferLines];
                              updated[idx]!.qty = parseInt(e.target.value, 10) || 1;
                              setTransferLines(updated);
                            }}
                            className="h-8 text-xs font-mono font-bold text-right"
                          />
                        </td>
                        <td className="p-1 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (transferLines.length === 1) {
                                setTransferLines([{ itemId: equipment[0]?.id || '', qty: 1 }]);
                              } else {
                                setTransferLines(transferLines.filter((_, i) => i !== idx));
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Remove item"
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

            {/* Inward Condition Grading Sign-Off Pad */}
            <SignaturePad
              title="Condition Grading Receiver Sign-Off (Rule 55)"
              subtitle="Driver or site supervisor signature acknowledging Good, Damaged, and Lost counts"
              onSignatureChange={setInwardSignature}
            />

            <DialogFooter className="pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setTransferModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-amber-600 text-white hover:bg-amber-700 font-semibold">
                Dispatch Site Transfer Gate Pass
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Print Preview Modal (A4 & 80mm Thermal) */}
      {printChallan && (
        <Dialog open={!!printChallan} onOpenChange={() => setPrintChallan(null)}>
          <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto bg-slate-100/90 p-4 sm:p-6">
            <PrintPageStyle layout={printMode} />
            <DialogHeader className="no-print">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <DialogTitle className="text-base font-bold text-slate-900">
                  Delivery Challan Print Preview ({printMode})
                </DialogTitle>
                <div className="flex items-center gap-2 mr-8">
                  <div className="flex rounded-md border border-slate-200 bg-white p-0.5 text-xs shadow-2xs">
                    <button
                      onClick={() => setPrintMode('A4')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                        printMode === 'A4' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      A4 Standard (210×297mm)
                    </button>
                    <button
                      onClick={() => setPrintMode('THERMAL')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                        printMode === 'THERMAL' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      80mm Thermal Slip
                    </button>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(`/print/challan/${printChallan.id}?layout=${printMode}`, '_blank')}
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

            {/* Print Document: Dedicated 80mm Thermal Gate Pass vs A4 Standard */}
            {printMode === 'THERMAL' ? (
              <div className="thermal-receipt-container w-[76mm] max-w-[76mm] mx-auto p-2.5 bg-white text-black font-mono text-[11px] leading-tight border border-slate-300 rounded shadow-xs my-2">
                {/* Header */}
                <div className="text-center pb-2 border-b border-dashed border-black">
                  <h3 className="font-extrabold text-sm uppercase tracking-tight">{company.companyName}</h3>
                  <p className="text-[10px]">{company.address}, {company.city}</p>
                  <p className="text-[10px] font-bold">GSTIN: {company.gstin} | PH: {company.phone}</p>
                  <div className="inline-block mt-1 px-2 py-0.5 border border-black font-bold uppercase text-[10px]">
                    RULE 55 DELIVERY CHALLAN ({printChallan.type})
                  </div>
                </div>

                {/* Challan Info */}
                <div className="py-2 border-b border-dashed border-black text-[10px] space-y-0.5">
                  <div className="flex justify-between">
                    <span>DC NO: <strong>{printChallan.dcNumber}</strong></span>
                    <span>{formatDate(printChallan.challanDate)}</span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>VEHICLE: <strong>{printChallan.vehicleNo || 'Self Transport'}</strong></span>
                    <span>DRV: {printChallan.driverName || 'N/A'}</span>
                  </div>
                  <div className="pt-1 mt-1 border-t border-dotted border-slate-300">
                    <p className="font-bold uppercase text-[11px] truncate">{printChallan.party?.name}</p>
                    <p className="text-[10px] truncate text-slate-700">
                      Site: {printChallan.toSite?.siteName || printChallan.fromSite?.siteName || 'Main Yard'}
                    </p>
                    <p className="text-[10px]">GSTIN: {printChallan.party?.gstin || 'Unregistered'}</p>
                  </div>
                </div>

                {/* Equipment Items */}
                <div className="py-2 border-b border-dashed border-black space-y-1 text-[10px]">
                  <div className="flex justify-between font-bold border-b border-black pb-0.5 text-[9px] uppercase">
                    <span>Equipment Item</span>
                    <span>{printChallan.type === 'INWARD' ? 'Good / Dmg / Lost' : 'Dispatch Qty'}</span>
                  </div>
                  {printChallan.lines.map((l: any, i: number) => (
                    <div key={i} className="flex justify-between items-start text-[10px]">
                      <span className="font-semibold text-slate-900 leading-tight pr-1 truncate max-w-[150px]">
                        {i + 1}. {l.item?.name}
                      </span>
                      <span className="font-bold text-black font-mono whitespace-nowrap">
                        {printChallan.type === 'INWARD'
                          ? `${l.qtyGood}G / ${l.qtyDamaged}D / ${l.qtyLost}L`
                          : `${l.qtyGood} ${l.item?.unit || 'Nos'}`}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Notes if any */}
                {printChallan.notes && (
                  <div className="py-1 border-b border-dashed border-black text-[9px] text-slate-700">
                    <span>Notes: {printChallan.notes}</span>
                  </div>
                )}

                {/* Signatures */}
                <div className="pt-4 pb-1 text-[9px] border-t border-dashed border-black space-y-2">
                  <div className="flex justify-between items-start">
                    <div className="text-left max-w-[125px]">
                      <span className="font-bold uppercase block text-[8px]">Driver / Receiver:</span>
                      {printChallan.receiverSignature ? (
                        <div className="mt-1">
                          <img
                            src={printChallan.receiverSignature}
                            alt="Receiver Signature"
                            className="h-9 max-w-[110px] object-contain border border-black bg-white"
                          />
                          <span className="block text-[8px] font-bold mt-0.5 truncate">
                            {printChallan.receiverName || printChallan.driverName || 'Acknowledged'}
                          </span>
                        </div>
                      ) : (
                        <div className="h-9 w-20 border-b border-black mb-1 flex items-end">
                          <span className="text-[8px] text-slate-500">Sign Here</span>
                        </div>
                      )}
                    </div>
                    <div className="text-right max-w-[125px]">
                      <span className="font-bold uppercase block text-[8px]">Authorized Yard Mgr:</span>
                      <div className="h-9 w-24 border-b border-black mb-1 ml-auto flex items-end justify-end">
                        <span className="text-[8px] font-bold">{company.companyName ? company.companyName.split(' ')[0] : 'Demo'}</span>
                      </div>
                      <span className="block text-[8px] text-slate-600">Rule 55 Consignor</span>
                    </div>
                  </div>
                  <p className="text-center text-[8px] text-slate-500 border-t border-dotted border-slate-300 pt-1">
                    {printChallan.signedAt ? `Digitally verified on ${formatDate(printChallan.signedAt)}` : 'Security Gate Pass & Verification Slip'}
                  </p>
                </div>
              </div>
            ) : (
              /* A4 Full Sheet Challan: True 210mm x 297mm Standard */
              <div className="a4-print-document mx-auto p-8 sm:p-10 bg-white text-slate-900 shadow-lg border border-slate-200 text-xs flex flex-col justify-between my-2">
                <div className="space-y-4">
                  <div className="text-center pb-3 border-b border-slate-300">
                    <h3 className="font-extrabold text-base tracking-tight uppercase">{company.companyName}</h3>
                    <p className="text-[11px] text-slate-600">{company.address}, {company.city} - {company.stateCode}</p>
                    <p className="text-[11px] font-mono font-semibold">GSTIN: {company.gstin} | PH: {company.phone}</p>
                    <div className="inline-block mt-2 px-3 py-0.5 bg-slate-100 border border-slate-300 rounded font-bold uppercase tracking-wider text-[11px]">
                      RULE 55 DELIVERY CHALLAN ({printChallan.type})
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-[11px]">
                    <div>
                      <p><span className="font-semibold">Challan No:</span> <strong className="font-mono">{printChallan.dcNumber}</strong></p>
                      <p><span className="font-semibold">Date:</span> {formatDate(printChallan.challanDate)}</p>
                      <p><span className="font-semibold">Vehicle:</span> {printChallan.vehicleNo || 'Self Transport'}</p>
                      <p><span className="font-semibold">Driver:</span> {printChallan.driverName || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 uppercase">{printChallan.party?.name}</p>
                      <p className="text-slate-600">{printChallan.party?.address}</p>
                      <p><span className="font-semibold">Site:</span> {printChallan.toSite?.siteName || printChallan.fromSite?.siteName || 'Yard'}</p>
                      <p><span className="font-semibold">Party GSTIN:</span> {printChallan.party?.gstin || 'Unregistered'}</p>
                    </div>
                  </div>

                  <table className="w-full text-left my-3 border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-300 bg-slate-50 font-bold">
                        <th className="py-1 px-2">#</th>
                        <th className="py-1 px-2">Description of Equipment</th>
                        <th className="py-1 px-2 text-right">Good</th>
                        {printChallan.type === 'INWARD' && <th className="py-1 px-2 text-right">Damaged</th>}
                        {printChallan.type === 'INWARD' && <th className="py-1 px-2 text-right">Lost</th>}
                        <th className="py-1 px-2 text-right">Unit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono">
                      {printChallan.lines.map((l: any, i: number) => (
                        <tr key={i}>
                          <td className="py-1 px-2">{i + 1}</td>
                          <td className="py-1 px-2 font-sans font-medium">{l.item?.name}</td>
                          <td className="py-1 px-2 text-right font-bold">{l.qtyGood}</td>
                          {printChallan.type === 'INWARD' && <td className="py-1 px-2 text-right text-amber-700">{l.qtyDamaged}</td>}
                          {printChallan.type === 'INWARD' && <td className="py-1 px-2 text-right text-rose-700">{l.qtyLost}</td>}
                          <td className="py-1 px-2 text-right">{l.item?.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Rule 55 Dual-Box Signatory Section */}
                <div className="grid grid-cols-2 gap-6 pt-6 border-t-2 border-slate-800 text-[11px] mt-6">
                  <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70 flex flex-col justify-between h-32">
                    <div>
                      <span className="font-bold uppercase tracking-wider text-slate-700 text-[10px] block">
                        Transporter / Driver Sign-Off (Rule 55)
                      </span>
                      <p className="text-[9px] text-slate-500 mt-0.5">Acknowledgment of equipment count & condition on dispatch/return</p>
                    </div>

                    {printChallan.receiverSignature ? (
                      <div className="flex items-center gap-3 my-1">
                        <img
                          src={printChallan.receiverSignature}
                          alt="Receiver Signature"
                          className="h-14 max-w-[150px] object-contain border border-slate-300 bg-white rounded p-1 shadow-2xs"
                        />
                        <div className="text-[10px] text-slate-700 space-y-0.5">
                          <div className="font-bold text-slate-900">
                            {printChallan.receiverName || printChallan.driverName || 'Authorized Receiver'}
                          </div>
                          {printChallan.receiverPhone && <div className="font-mono text-[9px]">Ph: {printChallan.receiverPhone}</div>}
                          {printChallan.signedAt && (
                            <div className="text-emerald-700 font-mono text-[9px] font-semibold">
                              ✓ Signed: {formatDate(printChallan.signedAt)}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="h-14 border-b border-dashed border-slate-300 flex items-end text-slate-400 italic text-[10px] pb-1">
                        Driver / Transporter Signature on Gate Exit
                      </div>
                    )}

                    <div className="text-[9px] text-slate-500 border-t border-slate-200 pt-1 flex justify-between font-mono">
                      <span>Vehicle: {printChallan.vehicleNo || 'Self'}</span>
                      <span>Driver: {printChallan.driverName || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70 flex flex-col justify-between h-32 text-right">
                    <div>
                      <span className="font-bold uppercase tracking-wider text-slate-700 text-[10px] block">
                        For {company.companyName || 'ERP Demo Model'}
                      </span>
                      <p className="text-[9px] text-slate-500 mt-0.5">Authorized Yard In-Charge & Dispatch Officer</p>
                    </div>

                    <div className="text-slate-400 italic text-[10px] my-auto pr-2">
                      Authorized Signatory Stamp & Signature
                    </div>

                    <div className="text-[9px] text-slate-500 border-t border-slate-200 pt-1 font-mono">
                      Gate Pass issued under Rule 55 CGST Rules
                    </div>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* Standalone Gate Sign-Off Modal */}
      {signingChallan && (
        <Dialog open={!!signingChallan} onOpenChange={() => setSigningChallan(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PenTool className="h-5 w-5 text-emerald-600" />
                Capture Driver / Gate Sign-Off ({signingChallan.dcNumber})
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-slate-700 space-y-1">
                <div className="flex justify-between font-semibold">
                  <span>DC Number: <strong className="font-mono text-slate-900">{signingChallan.dcNumber}</strong></span>
                  <span className="font-mono">{formatDate(signingChallan.challanDate)}</span>
                </div>
                <div className="text-[11px] text-slate-600">
                  Contractor: <strong className="text-slate-900">{signingChallan.party?.name}</strong>
                </div>
                <div className="text-[11px] text-slate-500 flex justify-between font-mono">
                  <span>Vehicle: {signingChallan.vehicleNo || 'Self Pick-up'}</span>
                  <span>Driver: {signingChallan.driverName || 'N/A'}</span>
                </div>
              </div>

              <SignaturePad
                title="Driver Acknowledgment on Gate Pass"
                subtitle="Sign on screen to confirm receipt and equipment counts"
                initialSignerName={signingChallan.driverName || ''}
                initialSignerPhone={signingChallan.driverPhone || ''}
                onSignatureChange={setQuickSignature}
              />

              <DialogFooter className="pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={() => setSigningChallan(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!quickSignature}
                  onClick={async () => {
                    if (!quickSignature) return;
                    const res = await signChallanAction(signingChallan.id, {
                      receiverSignature: quickSignature.signatureDataUrl,
                      receiverName: quickSignature.signerName || signingChallan.driverName || 'Driver',
                      receiverPhone: quickSignature.signerPhone || signingChallan.driverPhone || null,
                    });
                    if (res.success) {
                      setFeedbackMsg(`Gate pass sign-off recorded successfully for ${signingChallan.dcNumber}!`);
                      setSigningChallan(null);
                      setQuickSignature(null);
                      router.refresh();
                    } else {
                      setFeedbackError(res.error || 'Failed to record signature');
                    }
                  }}
                  className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold"
                >
                  Save Gate Sign-Off
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Void Delivery Challan Confirmation Modal */}
      {voidingChallan && (
        <Dialog open={!!voidingChallan} onOpenChange={() => setVoidingChallan(null)}>
          <DialogContent className="max-w-md bg-white p-5">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-rose-700 flex items-center gap-2">
                <Ban className="h-5 w-5 text-rose-600" />
                Void Delivery Challan ({voidingChallan.dcNumber})
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-1">
                Warning: Voiding this challan will permanently reverse all inventory stock movements and cancel associated rental batches.
              </p>
            </DialogHeader>

            <form onSubmit={handleConfirmVoid} className="space-y-4 text-xs mt-2">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-900 space-y-1">
                <p className="font-semibold">Stock Reversal Effect:</p>
                <p className="text-[11px]">
                  {voidingChallan.type === 'OUTWARD'
                    ? '• Dispatched items will be returned to Live Yard Available stock.'
                    : '• Returned items will be deducted from yard and restored to customer site holding.'}
                </p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Cancellation / Void Reason *
                </label>
                <Input
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="e.g. Vehicle breakdown before departure / Duplicate entry"
                  required
                  className="h-8 text-xs"
                />
              </div>

              <DialogFooter className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <Button type="button" variant="outline" size="sm" onClick={() => setVoidingChallan(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isVoiding || !voidReason.trim()}
                  className="bg-rose-600 text-white hover:bg-rose-700 font-semibold"
                >
                  {isVoiding ? 'Reverting Stock...' : 'Confirm & Void Challan'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

