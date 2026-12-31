'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Receipt,
  Calendar,
  Calculator,
  Sparkles,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  X,
  Boxes,
  Search,
  Package,
  Check,
  Tag,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { resolveGstRate, calculateLineTax, calculateInvoiceTotals, GstOverrideLevel } from '@/lib/engines/tax-engine';
import { calculateRentalDays } from '@/lib/engines/rental-engine';
import { formatCurrency, formatDate } from '@/lib/utils';
import { finalizeInvoiceAction } from '@/actions/billing';
import Decimal from 'decimal.js';

interface BillingClientProps {
  parties: any[];
  equipment: any[];
  company: any;
  rentalBatches?: any[];
}

export function BillingClient({
  parties = [],
  equipment = [],
  company = {},
  rentalBatches = [],
}: BillingClientProps) {
  const router = useRouter();

  const [selectedPartyId, setSelectedPartyId] = React.useState(parties?.[0]?.id || '');
  const [selectedSiteId, setSelectedSiteId] = React.useState(parties?.[0]?.sites?.[0]?.id || '');
  const [billingFrom, setBillingFrom] = React.useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}-01`;
  });
  const [billingTo, setBillingTo] = React.useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const lastDay = new Date(y, m, 0).getDate();
    return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  });
  const [docType, setDocType] = React.useState<'TAX_INVOICE' | 'BILL_OF_SUPPLY' | 'ESTIMATE'>('TAX_INVOICE');
  const [taxMode, setTaxMode] = React.useState<'EXCLUSIVE' | 'INCLUSIVE' | 'EXEMPT'>('EXCLUSIVE');

  // Unified Gate Pass Dispatch State
  const [vehicleNo, setVehicleNo] = React.useState('TN 38 BE 4921');
  const [driverName, setDriverName] = React.useState('R. Murugan');
  const [driverPhone, setDriverPhone] = React.useState('+91 98421 98765');
  const [dispatchType, setDispatchType] = React.useState<'OUTWARD' | 'INWARD'>('OUTWARD');

  // Inventory modal picker state
  const [inventoryModalOpen, setInventoryModalOpen] = React.useState(false);
  const [itemSearch, setItemSearch] = React.useState('');

  const defaultDays = React.useMemo(() => {
    const f = new Date(billingFrom);
    const t = new Date(billingTo);
    if (isNaN(f.getTime()) || isNaN(t.getTime())) return 30;
    return Math.max(1, Math.ceil((t.getTime() - f.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  }, [billingFrom, billingTo]);

  const filteredEquipment = React.useMemo(() => {
    if (!itemSearch.trim()) return equipment;
    const q = itemSearch.toLowerCase();
    return equipment.filter(
      (e) => e.name?.toLowerCase().includes(q) || e.sku?.toLowerCase().includes(q) || e.category?.toLowerCase().includes(q)
    );
  }, [equipment, itemSearch]);

  // Overrides
  const [wholeBillOverride, setWholeBillOverride] = React.useState<number | null>(null);
  const [sectionOverrides, setSectionOverrides] = React.useState<Record<string, number | null>>({
    RENTAL: null,
    TRANSPORT: 5.0, // Standard GTA 5%
    HAMALI: 0.0,    // Exempt 0%
    DAMAGE: 18.0,
    SHORTAGE: 18.0,
    DEPOSIT_ADJUST: 0.0,
  });

  const matchingBatches = React.useMemo(() => {
    if (!rentalBatches || !selectedPartyId) return [];
    return rentalBatches.filter(
      (b) => b.partyId === selectedPartyId && (!selectedSiteId || b.siteId === selectedSiteId)
    );
  }, [rentalBatches, selectedPartyId, selectedSiteId]);

  // Billing lines
  const [lines, setLines] = React.useState<
    {
      id: string;
      section: 'RENTAL' | 'TRANSPORT' | 'HAMALI' | 'DAMAGE' | 'SHORTAGE' | 'DEPOSIT_ADJUST';
      itemId?: string;
      description: string;
      hsnSacCode: string;
      qty: number;
      days: number;
      rate: number;
      taxableAmount: number;
      rowGstOverride?: number | null;
      waivedDays?: number;
    }[]
  >([
    {
      id: '1',
      section: 'RENTAL',
      itemId: equipment[0]?.id,
      description: 'Adjustable Telescopic Spans (2.5m - 4m) Hire',
      hsnSacCode: '997312',
      qty: 120,
      days: 30,
      rate: 3.5,
      taxableAmount: 120 * 30 * 3.5,
      rowGstOverride: null,
      waivedDays: 0,
    },
    {
      id: '2',
      section: 'RENTAL',
      itemId: equipment[1]?.id,
      description: 'Adjustable M.S. Jackies / Props Hire',
      hsnSacCode: '997312',
      qty: 250,
      days: 30,
      rate: 2.5,
      taxableAmount: 250 * 30 * 2.5,
      rowGstOverride: null,
      waivedDays: 0,
    },
    {
      id: '3',
      section: 'TRANSPORT',
      description: 'Lorry Freight & Site Delivery Charges (GTA)',
      hsnSacCode: '996511',
      qty: 1,
      days: 1,
      rate: 3500,
      taxableAmount: 3500,
      rowGstOverride: null,
      waivedDays: 0,
    },
  ]);

  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  const handleAutoPopulateLines = () => {
    if (matchingBatches.length === 0) {
      setFeedbackError('No active equipment batches found for the selected contractor and site.');
      return;
    }
    const bFrom = new Date(billingFrom);
    const bTo = new Date(billingTo);

    const generatedLines = matchingBatches.map((b, idx) => {
      const bStart = new Date(b.startDate);
      const effStart = bStart > bFrom ? bStart : bFrom;
      const daysDiff = Math.max(1, Math.ceil((bTo.getTime() - effStart.getTime()) / (1000 * 60 * 60 * 24)) + 1);
      const chargeDays = Math.max(b.item?.minRentalDays || 1, daysDiff);
      const rate = b.ratePerDay || b.item?.dailyRate || 0;
      const qty = b.qtyRemaining;
      const taxable = qty * chargeDays * rate;

      return {
        id: `batch-${b.id}-${idx}`,
        section: 'RENTAL' as const,
        itemId: b.itemId,
        description: `${b.item?.name} Hire (${formatDate(effStart)} to ${formatDate(bTo)})`,
        hsnSacCode: '997312',
        qty,
        days: chargeDays,
        rate,
        taxableAmount: taxable,
        rowGstOverride: null,
        waivedDays: 0,
      };
    });

    setLines(generatedLines);
    setFeedbackMsg(`Auto-loaded ${generatedLines.length} active equipment rental lines from live site holdings!`);
  };


  const selectedParty = parties.find((p) => p.id === selectedPartyId);
  const isInterState = selectedParty ? selectedParty.stateCode !== company.stateCode : false;

  // Auto-set site when party changes
  React.useEffect(() => {
    if (selectedParty && selectedParty.sites.length > 0) {
      setSelectedSiteId(selectedParty.sites[0].id);
    }
  }, [selectedParty]);

  // Compute live tax breakdown with 4-level GST cascade
  const computedLines = React.useMemo(() => {
    return lines.map((line) => {
      // 1. Resolve GST rate via 4-level cascade
      const res = resolveGstRate({
        rowOverride: line.rowGstOverride,
        sectionOverride: sectionOverrides[line.section],
        wholeBillOverride: wholeBillOverride,
        taxGroupDefaultGstRate: 18.0,
      });

      // 2. Tax calculations
      const taxCalc = calculateLineTax({
        grossOrTaxableAmount: line.taxableAmount,
        gstRate: res.rate,
        taxMode,
        isInterState,
      });

      return {
        ...line,
        activeGstRate: res.rate.toNumber(),
        gstLevel: res.level,
        ...taxCalc,
      };
    });
  }, [lines, sectionOverrides, wholeBillOverride, taxMode, isInterState]);

  // Invoice Totals
  const totals = React.useMemo(() => {
    return calculateInvoiceTotals(computedLines);
  }, [computedLines]);

  const handleAddItemFromInventory = React.useCallback((item: any, qty = 1) => {
    const rate = item.dailyRate || (item.monthlyRate ? +(item.monthlyRate / 30).toFixed(2) : 0);
    const newId = `item-${item.id}-${Date.now()}`;
    setLines((prev) => [
      ...prev,
      {
        id: newId,
        section: 'RENTAL',
        itemId: item.id,
        description: `${item.name} Hire`,
        hsnSacCode: item.hsnSacCode || '997312',
        qty: Number(qty) || 1,
        days: defaultDays,
        rate: Number(rate) || 0,
        taxableAmount: (Number(qty) || 1) * defaultDays * (Number(rate) || 0),
        rowGstOverride: null,
        waivedDays: 0,
      },
    ]);
    setFeedbackMsg(`Added ${item.name} (${qty} ${item.unit || 'units'} @ ₹${rate}/day for ${defaultDays} days) from inventory!`);
  }, [defaultDays]);

  const handleAddLine = React.useCallback((section: any) => {
    if (section === 'RENTAL') {
      const eq = equipment[0];
      const rate = eq ? (eq.dailyRate || (eq.monthlyRate ? +(eq.monthlyRate / 30).toFixed(2) : 0)) : 10;
      const newId = String(Date.now());
      setLines((prev) => [
        ...prev,
        {
          id: newId,
          section: 'RENTAL',
          itemId: eq?.id,
          description: eq ? `${eq.name} Hire` : 'Equipment Rental Hire',
          hsnSacCode: eq?.hsnSacCode || '997312',
          qty: 1,
          days: defaultDays,
          rate,
          taxableAmount: 1 * defaultDays * rate,
          rowGstOverride: null,
          waivedDays: 0,
        },
      ]);
    } else {
      const newId = String(Date.now());
      let defDesc = `${section} Charge`;
      let defSac = '997312';
      let defRate = 500;
      if (section === 'TRANSPORT') {
        defDesc = 'Lorry Freight & Site Delivery Charges (GTA)';
        defSac = '996511';
        defRate = 3500;
      } else if (section === 'HAMALI') {
        defDesc = 'Site Loading & Unloading (Hamali) Charges';
        defSac = '996511';
        defRate = 800;
      } else if (section === 'DAMAGE') {
        defDesc = 'Damaged Props/Spans Welding & Straightening Repair';
        defSac = '997312';
        defRate = 1200;
      } else if (section === 'SHORTAGE') {
        defDesc = 'Lost / Missing Equipment Replacement Fee';
        defSac = '997312';
        defRate = 2500;
      } else if (section === 'DEPOSIT_ADJUST') {
        defDesc = 'Caution Deposit Deduction / Refund Adjustment';
        defSac = '997312';
        defRate = -5000;
      }
      setLines((prev) => [
        ...prev,
        {
          id: newId,
          section,
          description: defDesc,
          hsnSacCode: defSac,
          qty: 1,
          days: 1,
          rate: defRate,
          taxableAmount: defRate,
          rowGstOverride: null,
          waivedDays: 0,
        },
      ]);
    }
  }, [equipment, defaultDays]);

  const handlePartyChange = (newPartyId: string) => {
    setSelectedPartyId(newPartyId);
    const party = parties.find((p) => p.id === newPartyId);
    if (party && party.sites && party.sites.length > 0) {
      setSelectedSiteId(party.sites[0].id);
    } else {
      setSelectedSiteId('');
    }
  };

  const handleFinalize = React.useCallback(async () => {
    setFeedbackMsg(null);
    setFeedbackError(null);

    if (computedLines.length === 0) {
      setFeedbackError('Please add at least one line item before finalizing the bill.');
      return;
    }

    const res = await finalizeInvoiceAction({
      partyId: selectedPartyId,
      siteId: selectedSiteId ? selectedSiteId : null,
      billingFrom: new Date(billingFrom),
      billingTo: new Date(billingTo),
      docType,
      taxMode,
      wholeBillGstOverride: wholeBillOverride,
      isInterState,
      dispatchType,
      vehicleNo: company?.enableGatePassOnInvoice ? vehicleNo : null,
      driverName: company?.enableGatePassOnInvoice ? driverName : null,
      driverPhone: company?.enableGatePassOnInvoice ? driverPhone : null,
      lines: computedLines.map((l) => ({
        section: l.section,
        itemId: l.itemId || null,
        description:
          l.waivedDays && l.waivedDays > 0
            ? `${l.description} (${l.days - l.waivedDays} billable days, ${l.waivedDays}d weather/idle credit)`
            : l.description,
        hsnSacCode: l.hsnSacCode,
        qty: Number(l.qty) || 1,
        days: Number(l.days) || 1,
        rate: Number(l.rate) || 0,
        taxableAmount: typeof l.taxableAmount === 'number' ? l.taxableAmount : (l.taxableAmount as any).toNumber(),
        appliedGstPct: l.activeGstRate,
      })),
    });

    if (res.success) {
      setFeedbackMsg(`Tax Invoice ${res.invoice?.invoiceNo} finalized and posted to General Ledger!`);
      router.push('/invoices');
    } else {
      setFeedbackError(res.error || 'Failed to finalize invoice.');
    }
  }, [computedLines, selectedPartyId, selectedSiteId, billingFrom, billingTo, docType, taxMode, wholeBillOverride, isInterState, router]);

  // Keyboard shortcuts: Alt+S or Ctrl+S to Finalize, Alt+A to Add Line
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.altKey && (e.key === 's' || e.key === 'S')) || (e.ctrlKey && (e.key === 's' || e.key === 'S'))) {
        e.preventDefault();
        handleFinalize();
      }
      if (e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        handleAddLine('RENTAL');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleFinalize, handleAddLine]);

  return (
    <div className="space-y-5">
      {/* Messages */}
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
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Rental Billing Generator & Pro-Rata Invoicing</h2>
          <p className="text-xs text-slate-500">
            Automated equipment day-count billing with 4-Level GST Engine & Double-Entry posting
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={`font-mono text-xs px-2.5 py-1 ${
              isInterState ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-blue-50 text-blue-800 border-blue-300'
            }`}
          >
            {isInterState ? '⚡ INTER-STATE (IGST Only)' : 'INTRA-STATE (CGST + SGST)'}
          </Badge>

          <Button onClick={handleFinalize} className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold shadow-xs">
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
            Finalize & Post Invoice (Alt+S)
          </Button>
        </div>
      </div>

      {/* Configuration Strip: Party, Dates, Tax Mode, Whole-Bill Override */}
      <Card className="border-slate-200/80 shadow-2xs">
        <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Contractor / Party *</label>
            <select
              value={selectedPartyId}
              onChange={(e) => handlePartyChange(e.target.value)}
              className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-medium"
            >
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.stateCode === '33' ? 'TN' : `State ${p.stateCode}`})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Project Site</label>
            <select
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              <option value="">All Sites Combined</option>
              {selectedParty?.sites.map((s: any) => (
                <option key={s.id} value={s.id}>{s.siteName}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Billing Period</label>
            <div className="flex items-center gap-1">
              <Input
                type="date"
                value={billingFrom}
                onChange={(e) => setBillingFrom(e.target.value)}
                className="h-8 text-xs font-mono px-1.5"
              />
              <span className="text-slate-400">to</span>
              <Input
                type="date"
                value={billingTo}
                onChange={(e) => setBillingTo(e.target.value)}
                className="h-8 text-xs font-mono px-1.5"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Document & Tax Mode</label>
            <div className="flex gap-1">
              <select
                value={docType}
                onChange={(e: any) => setDocType(e.target.value)}
                className="w-1/2 h-8 rounded-md border border-input bg-background px-1 text-xs"
              >
                <option value="TAX_INVOICE">Tax Invoice</option>
                <option value="BILL_OF_SUPPLY">Bill of Supply</option>
                <option value="ESTIMATE">Estimate</option>
              </select>
              <select
                value={taxMode}
                onChange={(e: any) => setTaxMode(e.target.value)}
                className="w-1/2 h-8 rounded-md border border-input bg-background px-1 text-xs"
              >
                <option value="EXCLUSIVE">Exclusive</option>
                <option value="INCLUSIVE">Inclusive</option>
                <option value="EXEMPT">Exempt</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Whole-Bill GST Override (Level 3)</label>
            <select
              value={wholeBillOverride !== null ? String(wholeBillOverride) : 'NONE'}
              onChange={(e) => setWholeBillOverride(e.target.value === 'NONE' ? null : Number(e.target.value))}
              className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold text-slate-800"
            >
              <option value="NONE">No Whole-Bill Override (Use L1 / L2 / L4)</option>
              <option value="0">0% (Exempt Whole Bill)</option>
              <option value="5">5% (GTA Flat Bill)</option>
              <option value="12">12% Flat Bill</option>
              <option value="18">18% Standard Flat</option>
              <option value="28">28% Luxury Flat</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Unified Gate Pass & Dispatch Logistics Configuration (When Enabled) */}
      {company?.enableGatePassOnInvoice && (
        <Card className="border-emerald-200 bg-emerald-50/20 shadow-2xs">
          <CardHeader className="p-3 pb-2 border-b border-emerald-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <CardTitle className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                Unified Gate Pass &amp; Dispatch Logistics (Active Mode)
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px] bg-white text-emerald-800 border-emerald-300 font-mono">
              Delivery Challan Integrated
            </Badge>
          </CardHeader>
          <CardContent className="p-3 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Pass Type</label>
              <select
                value={dispatchType}
                onChange={(e: any) => setDispatchType(e.target.value)}
                className="w-full h-8 rounded border border-slate-300 bg-white px-2 text-xs font-bold text-slate-900"
              >
                <option value="OUTWARD">Outward Gate Pass</option>
                <option value="INWARD">Inward Return Pass</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Vehicle / Lorry No</label>
              <Input
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                placeholder="TN 38 BE 4921"
                className="h-8 text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Driver Name</label>
              <Input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="R. Murugan"
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Driver Contact</label>
              <Input
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="+91 98421 98765"
                className="h-8 text-xs font-mono"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bill Line Items Grid with 4-Level Tax Badges */}
      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-2 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-bold text-slate-900">Line Items & Hierarchical GST Resolution</CardTitle>
            <span className="text-[10px] text-slate-500 font-mono">({computedLines.length} line items)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => setInventoryModalOpen(true)}
              className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-2xs gap-1"
              title="Browse & pick rental equipment items from inventory"
            >
              <Boxes className="h-3.5 w-3.5" />
              + Add from Inventory ({equipment.length})
            </Button>
            <Button
              size="sm"
              onClick={handleAutoPopulateLines}
              className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-2xs"
              title="Automatically calculate pro-rata rental lines from active site holdings"
            >
              <Sparkles className="h-3 w-3 mr-1 text-blue-200" />
              Auto-Load Site Holdings ({matchingBatches.length})
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleAddLine('RENTAL')} className="h-7 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">
              + Add Rental Line
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleAddLine('TRANSPORT')} className="h-7 text-xs font-semibold text-blue-700 hover:bg-blue-50">
              + Add Transport
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleAddLine('HAMALI')} className="h-7 text-xs font-semibold text-purple-700 hover:bg-purple-50">
              + Add Hamali
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleAddLine('DAMAGE')} className="h-7 text-xs font-semibold text-rose-700 hover:bg-rose-50">
              + Add Damage Fee
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleAddLine('DEPOSIT_ADJUST')} className="h-7 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              + Offset Deposit
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Section</th>
                  <th className="py-2.5 px-3">Description & HSN</th>
                  <th className="py-2.5 px-2 text-right w-16">Qty</th>
                  <th className="py-2.5 px-2 text-right w-16">Days</th>
                  <th className="py-2.5 px-2 text-right w-20">Idle / Rain</th>
                  <th className="py-2.5 px-2 text-right w-24">Rate (₹)</th>
                  <th className="py-2.5 px-3 text-right w-28">Taxable (₹)</th>
                  <th className="py-2.5 px-3 text-center w-28">GST % (Level)</th>
                  <th className="py-2.5 px-3 text-right w-28">GST Tax (₹)</th>
                  <th className="py-2.5 px-3 text-right w-28">Line Total (₹)</th>
                  <th className="py-2.5 px-2 text-center w-10">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {computedLines.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Receipt className="h-8 w-8 text-slate-300" />
                        <p className="text-xs font-medium text-slate-600">No billable lines in this invoice draft.</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs gap-1 border-slate-300"
                            onClick={() => handleAddLine('RENTAL')}
                          >
                            <Plus className="h-3.5 w-3.5 text-blue-600" /> Add Rental Line
                          </Button>
                          {matchingBatches.length > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              className="h-7 text-xs gap-1 bg-blue-600 hover:bg-blue-700 text-white"
                              onClick={handleAutoPopulateLines}
                            >
                              <Sparkles className="h-3.5 w-3.5" /> Auto-Load Site Holdings ({matchingBatches.length})
                            </Button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  computedLines.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors h-11">
                      <td className="py-2 px-3">
                        <select
                          value={row.section}
                          onChange={(e) => {
                            const newSection = e.target.value as any;
                            setLines(
                              lines.map((l) => {
                                if (l.id !== row.id) return l;
                                let sac = l.hsnSacCode;
                                let desc = l.description;
                                let rate = l.rate;
                                if (newSection === 'TRANSPORT') {
                                  sac = '996511';
                                  desc = 'Lorry Freight & Site Delivery Charges (GTA)';
                                  rate = 3500;
                                } else if (newSection === 'HAMALI') {
                                  sac = '996511';
                                  desc = 'Site Loading & Unloading (Hamali) Charges';
                                  rate = 800;
                                } else if (newSection === 'DAMAGE') {
                                  sac = '997312';
                                  desc = 'Damaged Props/Spans Welding & Straightening Repair';
                                  rate = 1200;
                                } else if (newSection === 'SHORTAGE') {
                                  sac = '997312';
                                  desc = 'Lost / Missing Equipment Replacement Fee';
                                  rate = 2500;
                                } else if (newSection === 'RENTAL') {
                                  sac = '997312';
                                  const eq = equipment.find((e) => e.id === l.itemId) || equipment[0];
                                  desc = eq ? `${eq.name} Hire` : 'Equipment Rental Hire';
                                  rate = eq ? (eq.dailyRate || (eq.monthlyRate ? +(eq.monthlyRate / 30).toFixed(2) : 10)) : 10;
                                }
                                return {
                                  ...l,
                                  section: newSection,
                                  hsnSacCode: sac,
                                  description: desc,
                                  rate,
                                  taxableAmount: l.qty * l.days * rate,
                                };
                              })
                            );
                          }}
                          className="h-7 rounded border border-slate-300 text-[10px] font-bold font-mono px-1.5 bg-white text-slate-800 shadow-2xs"
                        >
                          <option value="RENTAL">RENTAL</option>
                          <option value="TRANSPORT">TRANSPORT</option>
                          <option value="HAMALI">HAMALI</option>
                          <option value="DAMAGE">DAMAGE</option>
                          <option value="SHORTAGE">SHORTAGE</option>
                          <option value="DEPOSIT_ADJUST">DEPOSIT_ADJ</option>
                        </select>
                      </td>

                      <td className="py-2 px-3">
                        {row.section === 'RENTAL' ? (
                          <div className="space-y-1 min-w-[240px]">
                            <div className="flex items-center gap-1.5">
                              <Boxes className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                              <select
                                value={row.itemId || ''}
                                onChange={(e) => {
                                  const selectedId = e.target.value;
                                  const selectedItem = equipment.find((eq) => eq.id === selectedId);
                                  if (selectedItem) {
                                    const itemRate =
                                      selectedItem.dailyRate ||
                                      (selectedItem.monthlyRate ? +(selectedItem.monthlyRate / 30).toFixed(2) : row.rate);
                                    setLines(
                                      lines.map((l) =>
                                        l.id === row.id
                                          ? {
                                              ...l,
                                              itemId: selectedItem.id,
                                              description: `${selectedItem.name} Hire`,
                                              hsnSacCode: selectedItem.hsnSacCode || '997312',
                                              rate: itemRate,
                                              taxableAmount: l.qty * l.days * itemRate,
                                            }
                                          : l
                                      )
                                    );
                                  } else {
                                    setLines(lines.map((l) => (l.id === row.id ? { ...l, itemId: undefined } : l)));
                                  }
                                }}
                                className="w-full h-7 rounded border border-slate-300 bg-white px-2 text-xs font-bold text-slate-800 shadow-2xs focus:ring-1 focus:ring-blue-500"
                              >
                                <option value="">-- Select from Inventory --</option>
                                {equipment.map((eq) => (
                                  <option key={eq.id} value={eq.id}>
                                    {eq.name} ({eq.sku}) · ₹{eq.dailyRate}/d {eq.monthlyRate ? `(₹${eq.monthlyRate}/mo)` : ''}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="flex items-center gap-2 pl-5 text-[10px]">
                              <input
                                type="text"
                                value={row.description}
                                onChange={(e) => {
                                  const desc = e.target.value;
                                  setLines(lines.map((l) => (l.id === row.id ? { ...l, description: desc } : l)));
                                }}
                                placeholder="Custom line note / site remarks..."
                                className="flex-1 h-5 px-1.5 rounded border border-slate-200 bg-slate-50/70 text-[10px] text-slate-600 focus:bg-white focus:outline-none"
                                title="Custom billing description"
                              />
                              <span className="font-mono text-slate-400 shrink-0">SAC: {row.hsnSacCode}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1 min-w-[240px]">
                            <Input
                              type="text"
                              value={row.description}
                              onChange={(e) => {
                                const desc = e.target.value;
                                setLines(lines.map((l) => (l.id === row.id ? { ...l, description: desc } : l)));
                              }}
                              className="h-7 text-xs font-semibold text-slate-800"
                            />
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                              <span>SAC/HSN:</span>
                              <input
                                type="text"
                                value={row.hsnSacCode}
                                onChange={(e) => {
                                  const sac = e.target.value;
                                  setLines(lines.map((l) => (l.id === row.id ? { ...l, hsnSacCode: sac } : l)));
                                }}
                                className="w-16 h-4 px-1 rounded border border-slate-200 text-[10px] font-mono text-slate-700 focus:bg-white"
                              />
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-2 text-right">
                        <Input
                          type="number"
                          min="1"
                          value={row.qty}
                          onChange={(e) => {
                            const q = parseFloat(e.target.value) || 0;
                            setLines(
                              lines.map((l) => {
                                if (l.id !== row.id) return l;
                                const billable = l.section === 'RENTAL' ? Math.max(0, l.days - (l.waivedDays || 0)) : 1;
                                return { ...l, qty: q, taxableAmount: Math.round(q * billable * l.rate * 100) / 100 };
                              })
                            );
                          }}
                          className="h-7 text-xs font-mono text-right p-1"
                        />
                      </td>

                      <td className="py-2 px-2 text-right">
                        <Input
                          type="number"
                          min="1"
                          value={row.days}
                          disabled={row.section !== 'RENTAL'}
                          onChange={(e) => {
                            const d = parseInt(e.target.value, 10) || 1;
                            setLines(
                              lines.map((l) => {
                                if (l.id !== row.id) return l;
                                const billable = Math.max(0, d - (l.waivedDays || 0));
                                return { ...l, days: d, taxableAmount: Math.round(l.qty * billable * l.rate * 100) / 100 };
                              })
                            );
                          }}
                          className="h-7 text-xs font-mono text-right p-1 disabled:opacity-40"
                        />
                      </td>

                      <td className="py-2 px-2 text-right">
                        {row.section === 'RENTAL' ? (
                          <div className="space-y-0.5">
                            <Input
                              type="number"
                              min="0"
                              max={row.days}
                              value={row.waivedDays || 0}
                              onChange={(e) => {
                                const w = Math.max(0, parseInt(e.target.value, 10) || 0);
                                setLines(
                                  lines.map((l) => {
                                    if (l.id !== row.id) return l;
                                    const billable = Math.max(0, l.days - w);
                                    return {
                                      ...l,
                                      waivedDays: w,
                                      taxableAmount: Math.round(l.qty * billable * l.rate * 100) / 100,
                                    };
                                  })
                                );
                              }}
                              className="h-7 text-xs font-mono text-right p-1 text-blue-700 font-semibold"
                              title="Monsoon rain, strike or curing off-hire idle days"
                            />
                            {(row.waivedDays || 0) > 0 && (
                              <span className="block text-[9px] font-mono text-blue-600 font-bold text-right">
                                {Math.max(0, row.days - (row.waivedDays || 0))}d billed
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 block text-center">-</span>
                        )}
                      </td>

                      <td className="py-2 px-2 text-right">
                        <Input
                          type="number"
                          step="0.01"
                          value={row.rate}
                          onChange={(e) => {
                            const r = parseFloat(e.target.value) || 0;
                            setLines(
                              lines.map((l) => {
                                if (l.id !== row.id) return l;
                                const billable = l.section === 'RENTAL' ? Math.max(0, l.days - (l.waivedDays || 0)) : 1;
                                return { ...l, rate: r, taxableAmount: Math.round(l.qty * billable * r * 100) / 100 };
                              })
                            );
                          }}
                          className="h-7 text-xs font-mono text-right p-1 font-bold"
                        />
                        {row.section === 'RENTAL' && row.itemId && (() => {
                          const eq = equipment.find((e) => e.id === row.itemId);
                          if (!eq || !eq.monthlyRate) return null;
                          const monthlyDailyEquivalent = +(eq.monthlyRate / 30).toFixed(2);
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                setLines(
                                  lines.map((l) =>
                                    l.id === row.id
                                      ? {
                                          ...l,
                                          rate: monthlyDailyEquivalent,
                                          taxableAmount: l.qty * l.days * monthlyDailyEquivalent,
                                        }
                                      : l
                                  )
                                );
                              }}
                              className="mt-0.5 text-[9px] text-blue-600 hover:text-blue-800 font-mono block text-right hover:underline"
                              title={`Apply monthly rate equivalent: ₹${eq.monthlyRate}/mo ÷ 30 = ₹${monthlyDailyEquivalent}/day`}
                            >
                              mo: ₹{monthlyDailyEquivalent}/d
                            </button>
                          );
                        })()}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(row.taxableAmount.toNumber())}
                      </td>

                      {/* 4-Level GST Resolver & Indicator */}
                      <td className="py-2 px-3 text-center">
                        <div className="flex items-center justify-center gap-1 font-mono">
                          <select
                            value={row.rowGstOverride !== null && row.rowGstOverride !== undefined ? String(row.rowGstOverride) : 'CASCADE'}
                            onChange={(e) => {
                              const val = e.target.value === 'CASCADE' ? null : Number(e.target.value);
                              setLines(lines.map((l) => l.id === row.id ? { ...l, rowGstOverride: val } : l));
                            }}
                            className="h-6 rounded border border-slate-300 text-[11px] font-bold px-1"
                          >
                            <option value="CASCADE">{row.activeGstRate}%</option>
                            <option value="0">0%</option>
                            <option value="5">5%</option>
                            <option value="12">12%</option>
                            <option value="18">18%</option>
                            <option value="28">28%</option>
                          </select>
                          <Badge
                            variant="outline"
                            className={`text-[9px] px-1 py-0 font-bold ${
                              row.gstLevel === 'ROW'
                                ? 'bg-purple-100 text-purple-800 border-purple-300'
                                : row.gstLevel === 'SECTION'
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : row.gstLevel === 'BILL'
                                ? 'bg-rose-100 text-rose-800 border-rose-300'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                            title={`GST resolved via: ${row.gstLevel}`}
                          >
                            {row.gstLevel}
                          </Badge>
                        </div>
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-medium text-slate-700">
                        {formatCurrency(row.taxAmount.toNumber())}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(row.lineTotal.toNumber())}
                      </td>

                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => setLines(lines.filter((l) => l.id !== row.id))}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                          title="Remove line"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Invoice Totals Summary Strip */}
      <div className="flex justify-end">
        <Card className="w-full sm:w-96 border-slate-200/90 shadow-sm bg-white">
          <CardContent className="p-4 space-y-2 text-xs font-mono">
            <div className="flex justify-between items-center text-slate-600">
              <span>Taxable Subtotal:</span>
              <span className="font-bold text-slate-900">{formatCurrency(totals.subtotal.toNumber())}</span>
            </div>

            {isInterState ? (
              <div className="flex justify-between items-center text-amber-700 font-semibold">
                <span>Output IGST:</span>
                <span>{formatCurrency(totals.totalIgst.toNumber())}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center text-blue-700">
                  <span>Output CGST (50%):</span>
                  <span>{formatCurrency(totals.totalCgst.toNumber())}</span>
                </div>
                <div className="flex justify-between items-center text-blue-700">
                  <span>Output SGST (50%):</span>
                  <span>{formatCurrency(totals.totalSgst.toNumber())}</span>
                </div>
              </>
            )}

            <div className="flex justify-between items-center text-slate-500 pt-1 border-t border-slate-100">
              <span>Total GST Taxes:</span>
              <span>{formatCurrency(totals.totalTax.toNumber())}</span>
            </div>

            <div className="flex justify-between items-center text-slate-500">
              <span>Round Off:</span>
              <span>{formatCurrency(totals.roundOff.toNumber())}</span>
            </div>

            <div className="flex justify-between items-center text-sm font-bold text-slate-900 pt-2 border-t-2 border-slate-900">
              <span className="font-sans uppercase">Grand Total:</span>
              <span className="text-base text-emerald-700">{formatCurrency(totals.grandTotal.toNumber())}</span>
            </div>
          </CardContent>
        </Card>
      </div>
      {/* Inventory Item Picker Modal */}
      <Dialog open={inventoryModalOpen} onOpenChange={setInventoryModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Boxes className="h-5 w-5 text-emerald-600" />
                <div>
                  <DialogTitle className="text-base font-bold text-slate-900">
                    Select Equipment from Inventory
                  </DialogTitle>
                  <p className="text-xs text-slate-500">
                    Add standard rental equipment directly to invoice draft with live inventory stock & rates
                  </p>
                </div>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <Input
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder="Search by equipment name, SKU code, or category..."
                  className="pl-8 h-8 text-xs"
                />
              </div>
              <Badge variant="outline" className="font-mono text-xs px-2.5 py-1 text-slate-600">
                {filteredEquipment.length} Items Available
              </Badge>
            </div>

            <div className="border border-slate-200 rounded-md overflow-hidden max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">SKU</th>
                    <th className="py-2 px-3">Equipment Item Name</th>
                    <th className="py-2 px-3 text-center">Yard / Fleet Stock</th>
                    <th className="py-2 px-3 text-right">Daily Rate</th>
                    <th className="py-2 px-3 text-right">Monthly Rate</th>
                    <th className="py-2 px-3 text-center w-28">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {filteredEquipment.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500 font-sans">
                        No equipment found matching &quot;{itemSearch}&quot;
                      </td>
                    </tr>
                  ) : (
                    filteredEquipment.map((eq) => {
                      const isAlreadyInBill = lines.some((l) => l.itemId === eq.id);
                      return (
                        <tr key={eq.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2 px-3 font-bold text-slate-700">{eq.sku}</td>
                          <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                            {eq.name}
                            <span className="text-[10px] text-slate-400 block font-mono">
                              Unit: {eq.unit} | SAC: {eq.hsnSacCode || '997312'}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span className="font-bold text-emerald-700">{eq.yardAvailable}</span>
                            <span className="text-slate-400 text-[10px]"> / {eq.totalOwned} {eq.unit}</span>
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900">
                            {formatCurrency(eq.dailyRate)}/d
                          </td>
                          <td className="py-2 px-3 text-right text-slate-600">
                            {eq.monthlyRate ? `${formatCurrency(eq.monthlyRate)}/m` : '-'}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <Button
                              size="sm"
                              onClick={() => {
                                handleAddItemFromInventory(eq, 1);
                                setInventoryModalOpen(false);
                              }}
                              className="h-6 text-[11px] px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              {isAlreadyInBill ? 'Add Another' : 'Add to Bill'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <DialogFooter className="pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setInventoryModalOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

