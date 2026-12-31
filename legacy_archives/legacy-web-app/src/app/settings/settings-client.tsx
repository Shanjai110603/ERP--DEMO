'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Settings,
  Building,
  Save,
  Database,
  ShieldCheck,
  Download,
  Plus,
  X,
  Eye,
  FileText,
  QrCode,
  CheckCircle2,
  Landmark,
  Phone,
  Mail,
  MapPin,
  Hash,
  Sparkles,
  HelpCircle,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  updateCompanySettingsAction,
  updateFeeTogglesAction,
  createTaxGroupAction,
  updateTaxGroupAction,
  deleteTaxGroupAction,
} from '@/actions/settings';

interface SettingsClientProps {
  company: any;
  taxGroups: any[];
}

export function SettingsClient({ company, taxGroups }: SettingsClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<'PROFILE' | 'TAX_GROUPS' | 'FEES_TAXES' | 'BACKUP'>('PROFILE');
  const [addTaxModalOpen, setAddTaxModalOpen] = React.useState(false);
  const [editingTaxGroup, setEditingTaxGroup] = React.useState<any | null>(null);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  // Dynamic Fees and Taxes Toggles State
  const [toggles, setToggles] = React.useState({
    enableGst: company?.enableGst ?? true,
    enableIgst: company?.enableIgst ?? true,
    enableTransportFee: company?.enableTransportFee ?? true,
    enableHamaliFee: company?.enableHamaliFee ?? true,
    enableDamageFee: company?.enableDamageFee ?? true,
    enableShortageFee: company?.enableShortageFee ?? true,
    enableCautionDeposit: company?.enableCautionDeposit ?? true,
    enableRoundOff: company?.enableRoundOff ?? true,
    enableRepairModule: company?.enableRepairModule ?? true,
    enableHsnCode: company?.enableHsnCode ?? true,
    enableQrCodeOnPrint: company?.enableQrCodeOnPrint ?? true,
    enableGatePassOnInvoice: company?.enableGatePassOnInvoice ?? true,
  });

  const handleToggleChange = async (key: string, value: boolean) => {
    setToggles((prev) => ({ ...prev, [key]: value }));
    setFeedbackMsg(null);
    setFeedbackError(null);
    const res = await updateFeeTogglesAction({ [key]: value });
    if (res.success) {
      setFeedbackMsg(`Updated ${key} to ${value ? 'ENABLED' : 'DISABLED'}!`);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to update toggle');
    }
  };

  // Live preview state synchronized with form inputs
  const [preview, setPreview] = React.useState({
    companyName: company?.companyName || 'ERP Demo Model',
    tagline: company?.tagline || 'Centering, Scaffolding & Construction Machinery Rentals ERP',
    address: company?.address || 'SF No. 142/2A, Industrial Estate Road',
    city: company?.city || 'Coimbatore',
    state: company?.state || 'Tamil Nadu',
    stateCode: company?.stateCode || '33',
    gstin: company?.gstin || '33AABCS1429B1Z5',
    pan: company?.pan || 'AABCS1429B',
    phone: company?.phone || '+91 98422 12345',
    email: company?.email || 'demo@erpdemo.in',
    bankName: company?.bankName || 'State Bank of India',
    accountNo: company?.accountNo || '30129482910',
    ifsc: company?.ifsc || 'SBIN0000898',
    upiId: company?.upiId || 'erpdemo@sbi',
    dcPrefix: company?.dcPrefix || 'DC-',
    invoicePrefix: company?.invoicePrefix || 'INV-',
    graceHours: company?.graceHours !== undefined ? company.graceHours : 2,
  });

  const handleInputChange = (field: string, value: string) => {
    setPreview((prev) => ({ ...prev, [field]: value }));
  };

  const handleProfileSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setFeedbackError(null);
    const formData = new FormData(e.currentTarget);
    const res = await updateCompanySettingsAction(formData);
    if (res.success) {
      setFeedbackMsg('Company profile and white-label settings updated successfully!');
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to update settings');
    }
  };

  const handleAddTaxGroup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const res = await createTaxGroupAction({
      name: formData.get('name') as string,
      hsnSacCode: formData.get('hsnSacCode') as string,
      defaultGstRate: Number(formData.get('defaultGstRate')),
    });
    if (res.success) {
      setFeedbackMsg('Tax group added!');
      setAddTaxModalOpen(false);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to add tax group');
    }
  };

  const handleUpdateTaxSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingTaxGroup) return;
    const formData = new FormData(e.currentTarget);
    const res = await updateTaxGroupAction({
      id: editingTaxGroup.id,
      name: formData.get('name') as string,
      hsnSacCode: formData.get('hsnSacCode') as string,
      defaultGstRate: Number(formData.get('defaultGstRate')),
    });
    if (res.success) {
      setFeedbackMsg('Tax group updated successfully!');
      setEditingTaxGroup(null);
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to update tax group');
    }
  };

  const handleDeleteTaxGroup = async (id: string) => {
    if (!confirm('Are you sure you want to delete this Tax Group?')) return;
    setFeedbackMsg(null);
    setFeedbackError(null);
    const res = await deleteTaxGroupAction(id);
    if (res.success) {
      setFeedbackMsg('Tax group removed successfully!');
      router.refresh();
    } else {
      setFeedbackError(res.error || 'Failed to delete tax group');
    }
  };

  return (
    <div className="w-full space-y-6">
      {feedbackMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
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

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Company Settings & White-Label Profile</h2>
          <p className="text-xs text-slate-500">
            White-label enterprise profile, GSTIN configuration, print terms, prefixes, tax groups and local SQLite backup
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs bg-emerald-50 text-emerald-700 border-emerald-300 py-1 px-2.5">
            ● Active State: Tamil Nadu (Code 33)
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs w-fit">
        <button
          onClick={() => setActiveTab('PROFILE')}
          className={`px-3 py-1.5 rounded font-semibold transition-all ${
            activeTab === 'PROFILE' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Company Profile & Tax
        </button>
        <button
          onClick={() => setActiveTab('TAX_GROUPS')}
          className={`px-3 py-1.5 rounded font-semibold transition-all ${
            activeTab === 'TAX_GROUPS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Tax Groups ({taxGroups.length})
        </button>
        <button
          onClick={() => setActiveTab('FEES_TAXES')}
          className={`px-3 py-1.5 rounded font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'FEES_TAXES' ? 'bg-white text-emerald-700 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>Fees &amp; Taxes Toggles (12)</span>
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
        </button>
        <button
          onClick={() => setActiveTab('BACKUP')}
          className={`px-3 py-1.5 rounded font-semibold transition-all ${
            activeTab === 'BACKUP' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Backup & Portability
        </button>
      </div>

      {/* Tab 1: Profile Form (High-Density 2-Column Responsive Full-Width Layout) */}
      {activeTab === 'PROFILE' && (
        <form onSubmit={handleProfileSubmit} className="w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
            {/* Left Column (7 cols): Enterprise Details & Operations */}
            <div className="lg:col-span-7 space-y-5">
              {/* Card 1: Enterprise Profile */}
              <Card className="border-slate-200/80 shadow-2xs">
                <CardHeader className="p-4 pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-blue-600" />
                    <CardTitle className="text-sm font-bold text-slate-900">Enterprise White-Label Identity</CardTitle>
                  </div>
                  <Badge variant="secondary" className="text-[10px] font-mono">PAN & GST Verified</Badge>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Company / Enterprise Name *</label>
                      <Input
                        name="companyName"
                        defaultValue={preview.companyName}
                        onChange={(e) => handleInputChange('companyName', e.target.value)}
                        required
                        className="h-8 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Tagline</label>
                      <Input
                        name="tagline"
                        defaultValue={preview.tagline}
                        onChange={(e) => handleInputChange('tagline', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Yard / Registered Office Address *</label>
                    <Input
                      name="address"
                      defaultValue={preview.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      required
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">City *</label>
                      <Input
                        name="city"
                        defaultValue={preview.city}
                        onChange={(e) => handleInputChange('city', e.target.value)}
                        required
                        className="h-8 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">State *</label>
                      <Input
                        name="state"
                        defaultValue={preview.state}
                        onChange={(e) => handleInputChange('state', e.target.value)}
                        required
                        className="h-8 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">State Code *</label>
                      <Input
                        name="stateCode"
                        defaultValue={preview.stateCode}
                        onChange={(e) => handleInputChange('stateCode', e.target.value)}
                        required
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">GSTIN *</label>
                      <Input
                        name="gstin"
                        defaultValue={preview.gstin}
                        onChange={(e) => handleInputChange('gstin', e.target.value)}
                        required
                        className="h-8 text-xs font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">PAN Number *</label>
                      <Input
                        name="pan"
                        defaultValue={preview.pan}
                        onChange={(e) => handleInputChange('pan', e.target.value)}
                        required
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Phone Number *</label>
                      <Input
                        name="phone"
                        defaultValue={preview.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        required
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Billing Email *</label>
                      <Input
                        name="email"
                        type="email"
                        defaultValue={preview.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        required
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Card 2: Operational Prefixes & Rules */}
              <Card className="border-slate-200/80 shadow-2xs">
                <CardHeader className="p-4 pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-600" />
                    <CardTitle className="text-sm font-bold text-slate-900">Operational Prefixes & Print Terms</CardTitle>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-mono">Sequential Numbering</Badge>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Challan Prefix</label>
                      <Input
                        name="dcPrefix"
                        defaultValue={preview.dcPrefix}
                        onChange={(e) => handleInputChange('dcPrefix', e.target.value)}
                        required
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Invoice Prefix</label>
                      <Input
                        name="invoicePrefix"
                        defaultValue={preview.invoicePrefix}
                        onChange={(e) => handleInputChange('invoicePrefix', e.target.value)}
                        required
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Return Grace Hours</label>
                      <Input
                        name="graceHours"
                        type="number"
                        min="0"
                        max="24"
                        defaultValue={preview.graceHours}
                        onChange={(e) => handleInputChange('graceHours', e.target.value)}
                        required
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Default Terms & Conditions (Printed on Bills)</label>
                    <textarea
                      name="termsAndConditions"
                      defaultValue={company?.termsAndConditions || '1. Equipment must be inspected before dispatch.\n2. Damage/loss during hire will be charged at current replacement rates.\n3. Minimum hire period applies as per agreement.\n4. Hire charges continue until physical return at our yard.'}
                      rows={4}
                      className="w-full rounded-md border border-input bg-background p-2.5 text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-slate-400 font-sans"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                    <p className="text-[11px] text-slate-500">
                      Changes take effect immediately across all printed Delivery Challans and Tax Invoices.
                    </p>
                    <Button type="submit" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold shadow-xs">
                      <Save className="mr-1.5 h-3.5 w-3.5" />
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column (5 cols): Bank Settlement & Live Letterhead Preview */}
            <div className="lg:col-span-5 space-y-5">
              {/* Card 1: Bank & UPI Settlement Profile */}
              <Card className="border-slate-200/80 shadow-2xs bg-slate-50/50">
                <CardHeader className="p-4 pb-3 border-b border-slate-200/70 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-2">
                    <Landmark className="h-4 w-4 text-emerald-600" />
                    <CardTitle className="text-sm font-bold text-slate-900">Bank & Digital Settlement Hub</CardTitle>
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-800 text-[10px] font-mono border border-emerald-300">
                    UPI Direct
                  </Badge>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs">
                  <p className="text-slate-500 text-[11px] leading-tight">
                    These banking details and UPI Virtual Payment Address (VPA) are automatically formatted and printed at the bottom of all GST invoices.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Bank Name *</label>
                      <Input
                        name="bankName"
                        defaultValue={preview.bankName}
                        onChange={(e) => handleInputChange('bankName', e.target.value)}
                        required
                        className="h-8 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Account Number *</label>
                      <Input
                        name="accountNo"
                        defaultValue={preview.accountNo}
                        onChange={(e) => handleInputChange('accountNo', e.target.value)}
                        required
                        className="h-8 text-xs bg-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">IFSC Code *</label>
                      <Input
                        name="ifsc"
                        defaultValue={preview.ifsc}
                        onChange={(e) => handleInputChange('ifsc', e.target.value)}
                        required
                        className="h-8 text-xs bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">UPI ID (VPA) *</label>
                      <Input
                        name="upiId"
                        defaultValue={preview.upiId}
                        onChange={(e) => handleInputChange('upiId', e.target.value)}
                        required
                        className="h-8 text-xs bg-white font-mono text-emerald-700 font-semibold"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 rounded border border-emerald-200 bg-emerald-50/80 flex items-center justify-between text-emerald-900">
                    <div className="flex items-center gap-2">
                      <QrCode className="h-4 w-4 text-emerald-700 shrink-0" />
                      <div>
                        <span className="font-bold text-[11px] block">UPI Quick Settlement</span>
                        <span className="text-[10px] font-mono text-emerald-700">{preview.upiId}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-sans font-medium text-emerald-800 bg-emerald-200/60 px-1.5 py-0.5 rounded">
                      GPay / PhonePe / Paytm
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Card 2: Live Letterhead & Invoice Print Preview */}
              <Card className="border-slate-300 shadow-xs bg-white">
                <CardHeader className="p-3.5 pb-2 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-blue-600" />
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Live Print Letterhead Preview
                    </CardTitle>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-mono text-blue-700 bg-blue-50 border-blue-200">
                    A4 & Thermal Header
                  </Badge>
                </CardHeader>
                <CardContent className="p-4">
                  {/* Miniature Document Header Preview */}
                  <div className="border border-slate-300 rounded p-4 bg-slate-50/50 shadow-inner space-y-2">
                    <div className="border-b border-slate-200 pb-3 text-center">
                      <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                        {preview.companyName || 'YOUR COMPANY NAME'}
                      </h3>
                      {preview.tagline && (
                        <p className="text-[10px] italic text-slate-600 mt-0.5">{preview.tagline}</p>
                      )}
                      <p className="text-[10px] text-slate-600 mt-1 leading-snug">
                        {preview.address}, {preview.city}, {preview.state} - Code: {preview.stateCode}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 mt-1.5 font-mono text-[10px]">
                        <span className="bg-slate-200 px-1.5 py-0.5 rounded font-bold text-slate-800">
                          GSTIN: {preview.gstin}
                        </span>
                        <span className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-700">
                          PAN: {preview.pan}
                        </span>
                      </div>
                      <div className="flex items-center justify-center gap-3 mt-1 text-[10px] text-slate-500">
                        <span>Tel: {preview.phone}</span>
                        <span>•</span>
                        <span>Email: {preview.email}</span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>Sample Bill: {preview.invoicePrefix}2026-001</span>
                      <span>Challan: {preview.dcPrefix}0042</span>
                    </div>

                    <div className="p-2 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-600 flex justify-between items-center">
                      <span>Bank: {preview.bankName} | A/C: {preview.accountNo}</span>
                      <span className="text-emerald-700 font-bold">UPI: {preview.upiId}</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 text-center">
                    This letterhead automatically renders at the top of every GST Tax Invoice and Rule 55 Delivery Challan.
                  </p>
                </CardContent>
              </Card>

              {/* Card 3: White-Label Agency Architecture */}
              <Card className="border-slate-200/80 shadow-2xs bg-gradient-to-br from-slate-900 to-slate-800 text-white">
                <CardContent className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-100">
                    <Sparkles className="h-4 w-4 text-amber-400" />
                    <span>Zero-Auth White-Label Architecture</span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    Designed for rapid deployment. Software agencies can duplicate this instance for multiple contractor clients or equipment yards without login friction or credential locks.
                  </p>
                  <div className="pt-1 flex items-center gap-3 font-mono text-[10px] text-slate-400">
                    <span>Database: SQLite (dev.db)</span>
                    <span>•</span>
                    <span>Mode: Desktop Standalone PWA</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: Tax Groups (Full Width Enterprise Layout) */}
      {activeTab === 'TAX_GROUPS' && (
        <div className="w-full space-y-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-slate-200 shadow-2xs p-4">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Active Tax Groups</span>
              <p className="text-2xl font-bold text-slate-900 font-mono mt-1">{taxGroups.length}</p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Configured for line-item tax calculation</span>
            </Card>
            <Card className="border-slate-200 shadow-2xs p-4">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Scaffolding & Centering SAC</span>
              <p className="text-2xl font-bold text-blue-700 font-mono mt-1">997312 (18%)</p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Standard rental leasing rate</span>
            </Card>
            <Card className="border-slate-200 shadow-2xs p-4">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Freight & Transport SAC</span>
              <p className="text-2xl font-bold text-emerald-700 font-mono mt-1">996511 (5% / 12%)</p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Equipment logistics & transit charges</span>
            </Card>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Tax Groups Table (8 cols) */}
            <div className="xl:col-span-8">
              <Card className="border-slate-200/80 shadow-2xs">
                <CardHeader className="p-4 pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold text-slate-900">Configured Tax Groups</CardTitle>
                    <p className="text-[11px] text-slate-500">HSN/SAC codes and default GST rates applied on equipment rental line items</p>
                  </div>
                  <Button size="sm" onClick={() => setAddTaxModalOpen(true)} className="h-8 text-xs bg-blue-600 text-white hover:bg-blue-700 font-semibold shadow-xs">
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Tax Group
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                        <th className="py-2.5 px-4">Tax Group Name</th>
                        <th className="py-2.5 px-3">HSN / SAC</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3 text-right">Default GST %</th>
                        <th className="py-2.5 px-4 text-center">Status</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {taxGroups.map((tg) => (
                        <tr key={tg.id} className="hover:bg-slate-50 h-10">
                          <td className="py-1 px-4 font-sans font-semibold text-slate-800">{tg.name}</td>
                          <td className="py-1 px-3 text-slate-600 font-bold">{tg.hsnSacCode}</td>
                          <td className="py-1 px-3 font-sans text-slate-500 text-[11px]">
                            {tg.hsnSacCode.startsWith('9973') ? 'Leasing / Rental' : tg.hsnSacCode.startsWith('9965') ? 'Transportation' : 'General Goods'}
                          </td>
                          <td className="py-1 px-3 text-right font-bold text-slate-900">{tg.defaultGstRate}%</td>
                          <td className="py-1 px-4 text-center">
                            <Badge variant="outline" className="text-[10px] font-sans bg-emerald-50 text-emerald-700 border-emerald-300">
                              Active
                            </Badge>
                          </td>
                          <td className="py-1 px-4 text-right">
                            <div className="flex items-center justify-end gap-1 font-sans">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingTaxGroup(tg)}
                                className="h-6 px-1.5 text-[10px] text-blue-600 hover:text-blue-800"
                              >
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteTaxGroup(tg.id)}
                                className="h-6 px-1.5 text-[10px] text-rose-600 hover:text-rose-800"
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>

            {/* Tamil Nadu GST Rental Guidelines (4 cols) */}
            <div className="xl:col-span-4 space-y-4">
              <Card className="border-slate-200/80 shadow-2xs bg-slate-50/50">
                <CardHeader className="p-4 pb-2 border-b border-slate-200/70 bg-white">
                  <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    Statutory GST Rental Rules (Tamil Nadu)
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
                  <div className="space-y-1">
                    <span className="font-bold text-slate-900 block">1. Intrastate Supply (Within Tamil Nadu):</span>
                    <p className="text-[11px] text-slate-600">
                      When the customer site or billing address has State Code <strong>33</strong>, tax automatically splits into equal halves: <strong>CGST 9% + SGST 9%</strong>.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="font-bold text-slate-900 block">2. Interstate Supply (Outside Tamil Nadu):</span>
                    <p className="text-[11px] text-slate-600">
                      When billing contractors across state lines (e.g., Kerala - 32, Karnataka - 29, Andhra Pradesh - 37), the full <strong>18% IGST</strong> applies.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="font-bold text-slate-900 block">3. SAC 997312 Definition:</span>
                    <p className="text-[11px] text-slate-600">
                      "Leasing or rental services concerning scaffolding, centering sheets, adjustable spans, and construction equipment without operator."
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Dynamic Fees & Taxes Toggles (12 Feature Switches) */}
      {activeTab === 'FEES_TAXES' && (
        <div className="w-full space-y-6">
          <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Dynamic Fee, Tax &amp; Document Feature Configuration
              </h3>
              <p className="text-xs text-emerald-800/90 mt-0.5">
                Enable or disable statutory taxes, yard recovery fees, and document workflows based on client operational requirements. Changes take effect immediately across all documents.
              </p>
            </div>
            <Badge variant="outline" className="bg-white text-emerald-800 border-emerald-300 font-mono text-xs font-semibold py-1 px-3 shrink-0">
              {Object.values(toggles).filter(Boolean).length} of 12 Features Active
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Section 1: Statutory Taxes & Pricing */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <FileText className="h-4 w-4 text-blue-600" />
                <h4 className="text-xs font-bold text-slate-900 tracking-wider uppercase">Statutory Taxes &amp; Pricing</h4>
              </div>

              {/* Toggle 1: GST */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">GST Assessment</span>
                      <Badge className={toggles.enableGst ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableGst ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Computes CGST &amp; SGST on rental charges and maintains tax ledger postings.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableGst', !toggles.enableGst)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableGst ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableGst ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 2: IGST */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Inter-State IGST</span>
                      <Badge className={toggles.enableIgst ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableIgst ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Applies integrated 18% IGST when supplying to sites outside Tamil Nadu.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableIgst', !toggles.enableIgst)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableIgst ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableIgst ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 3: HSN/SAC */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">HSN / SAC 997312 Code</span>
                      <Badge className={toggles.enableHsnCode ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableHsnCode ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Displays statutory SAC/HSN codes on invoices, bills, and tax return exports.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableHsnCode', !toggles.enableHsnCode)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableHsnCode ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableHsnCode ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 4: Round Off */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Auto Round-Off (₹1)</span>
                      <Badge className={toggles.enableRoundOff ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableRoundOff ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Rounds invoice net amounts to nearest integer rupee to simplify cash settlement.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableRoundOff', !toggles.enableRoundOff)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableRoundOff ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableRoundOff ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>
            </div>

            {/* Section 2: Yard Logistics & Recovery */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <Layers className="h-4 w-4 text-amber-600" />
                <h4 className="text-xs font-bold text-slate-900 tracking-wider uppercase">Logistics &amp; Yard Recovery</h4>
              </div>

              {/* Toggle 5: Transport */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Transport / Freight Fee</span>
                      <Badge className={toggles.enableTransportFee ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableTransportFee ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Enables freight charges for outward delivery and inward return vehicle trips.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableTransportFee', !toggles.enableTransportFee)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableTransportFee ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableTransportFee ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 6: Hamali */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Hamali / Loading Fee</span>
                      <Badge className={toggles.enableHamaliFee ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableHamaliFee ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Enables yard labor and crane handling charges for loading/unloading centering.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableHamaliFee', !toggles.enableHamaliFee)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableHamaliFee ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableHamaliFee ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 7: Damage Fee */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Damage Fee Assessment</span>
                      <Badge className={toggles.enableDamageFee ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableDamageFee ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Charges contractors for bent props, damaged jacks, and welding repairs upon return.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableDamageFee', !toggles.enableDamageFee)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableDamageFee ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableDamageFee ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 8: Shortage Fee */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Shortage Fee Recovery</span>
                      <Badge className={toggles.enableShortageFee ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableShortageFee ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Bills contractors at replacement cost for unreturned or missing equipment.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableShortageFee', !toggles.enableShortageFee)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableShortageFee ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableShortageFee ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>
            </div>

            {/* Section 3: Documents & Workshop Engine */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <Building className="h-4 w-4 text-emerald-600" />
                <h4 className="text-xs font-bold text-slate-900 tracking-wider uppercase">Documents &amp; Modules</h4>
              </div>

              {/* Toggle 9: Unified Gate Pass on Invoice */}
              <Card className="border-emerald-200 bg-emerald-50/20 hover:border-emerald-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-emerald-950">Unified Gate Pass on Invoice</span>
                      <Badge className={toggles.enableGatePassOnInvoice ? 'bg-emerald-600 text-white text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableGatePassOnInvoice ? 'ACTIVE' : 'SEPARATE'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      Merges delivery challan dispatch (vehicle no, driver details, signature blocks) into Tax Invoices.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableGatePassOnInvoice', !toggles.enableGatePassOnInvoice)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableGatePassOnInvoice ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableGatePassOnInvoice ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 10: Caution Deposit */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Caution Deposit Ledger</span>
                      <Badge className={toggles.enableCautionDeposit ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableCautionDeposit ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Tracks refundable security deposits from contractors and handles bill offsets.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableCautionDeposit', !toggles.enableCautionDeposit)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableCautionDeposit ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableCautionDeposit ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 11: Repair Module */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Repair Workshop Bay</span>
                      <Badge className={toggles.enableRepairModule ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableRepairModule ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Activates yard workshop maintenance, technician labor logging, and scrap write-offs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableRepairModule', !toggles.enableRepairModule)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableRepairModule ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableRepairModule ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>

              {/* Toggle 12: UPI QR Code on Print */}
              <Card className="border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">UPI QR Code on Prints</span>
                      <Badge className={toggles.enableQrCodeOnPrint ? 'bg-emerald-100 text-emerald-800 text-[10px]' : 'bg-slate-100 text-slate-600 text-[10px]'}>
                        {toggles.enableQrCodeOnPrint ? 'ENABLED' : 'DISABLED'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Prints dynamic Bharat QR / UPI payment codes on Invoices and Challans for quick mobile settlement.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChange('enableQrCodeOnPrint', !toggles.enableQrCodeOnPrint)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      toggles.enableQrCodeOnPrint ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      toggles.enableQrCodeOnPrint ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Backup & Portability (3-Column Enterprise Full-Width Layout) */}
      {activeTab === 'BACKUP' && (
        <div className="w-full space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Local SQLite Storage */}
            <Card className="border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div>
                <CardHeader className="p-4 pb-2 border-b border-slate-100">
                  <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Database className="h-4 w-4 text-emerald-600" />
                    Local SQLite Data Storage
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs">
                  <p className="text-slate-600 leading-relaxed">
                    Your entire ERP workspace (stock balances, contractors, challans, invoices, and double-entry journals) runs on zero-configuration <strong>local SQLite (`dev.db`)</strong>.
                  </p>
                  <div className="p-3 rounded border border-slate-200 bg-slate-50 font-mono text-[11px] space-y-1 text-slate-700">
                    <div>Database: <span className="font-bold text-slate-900">prisma/dev.db</span></div>
                    <div>Portability: <span className="text-emerald-700 font-bold">100% Zero-Cloud Dependency</span></div>
                    <div>Engine: <span className="text-blue-700 font-bold">Prisma ORM + ANSI SQL</span></div>
                  </div>
                </CardContent>
              </div>
              <div className="p-4 pt-0">
                <Button onClick={() => window.open('/dev.db')} size="sm" className="w-full bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold shadow-xs">
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Download Local dev.db Backup
                </Button>
              </div>
            </Card>

            {/* Card 2: White-Label Agency Portability */}
            <Card className="border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div>
                <CardHeader className="p-4 pb-2 border-b border-slate-100">
                  <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Layers className="h-4 w-4 text-blue-600" />
                    White-Label Agency Deployment
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs text-slate-600 leading-relaxed">
                  <p>
                    Software agencies can white-label this ERP for unlimited equipment rental businesses. Simply duplicate the folder, update the Company Settings profile, and boot the application.
                  </p>
                  <div className="p-3 rounded border border-blue-100 bg-blue-50/60 text-blue-900 text-[11px] space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                      <span>Zero Authentication Friction</span>
                    </div>
                    <p className="text-blue-800 text-[10px] leading-tight">
                      Boots directly into the operational workspace. Operators never have to log in or remember passwords on billing counter PCs.
                    </p>
                  </div>
                </CardContent>
              </div>
              <div className="p-4 pt-0">
                <Button variant="outline" size="sm" onClick={() => setActiveTab('PROFILE')} className="w-full text-xs font-semibold">
                  Configure White-Label Profile <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>

            {/* Card 3: PostgreSQL Migration */}
            <Card className="border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div>
                <CardHeader className="p-4 pb-2 border-b border-slate-100">
                  <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-purple-600" />
                    Cloud PostgreSQL Ready
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs text-slate-600 leading-relaxed">
                  <p>
                    Built with strict ANSI SQL types (`Decimal`, `DateTime`, `Boolean`) and atomic Prisma transactions. Switch to multi-branch cloud hosting in 60 seconds:
                  </p>
                  <div className="p-3 rounded bg-slate-900 text-slate-100 font-mono text-[10px] space-y-1">
                    <div className="text-slate-400">// prisma/schema.prisma</div>
                    <div>datasource db &#123;</div>
                    <div className="text-emerald-400">  provider = &quot;postgresql&quot;</div>
                    <div className="text-amber-300">  url = env(&quot;DATABASE_URL&quot;)</div>
                    <div>&#125;</div>
                  </div>
                </CardContent>
              </div>
              <div className="p-4 pt-0">
                <Badge variant="outline" className="w-full justify-center py-1.5 text-[10px] font-mono text-purple-700 bg-purple-50 border-purple-200">
                  Ready for Supabase / Neon / RDS
                </Badge>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Add Tax Group Modal */}
      {addTaxModalOpen && (
        <Dialog open={addTaxModalOpen} onOpenChange={setAddTaxModalOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">Add Tax Group</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddTaxGroup} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tax Group Name *</label>
                <Input name="name" placeholder="e.g. Scaffolding Labor" required className="h-8 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">HSN / SAC Code *</label>
                <Input name="hsnSacCode" placeholder="6-digit code" required className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Default GST Rate (%) *</label>
                <Input name="defaultGstRate" type="number" step="0.01" defaultValue="18" required className="h-8 text-xs font-mono" />
              </div>
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setAddTaxModalOpen(false)}>Cancel</Button>
                <Button type="submit" size="sm" className="bg-blue-600 text-white hover:bg-blue-700 font-semibold">Save Tax Group</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Tax Group Modal */}
      {editingTaxGroup && (
        <Dialog open={!!editingTaxGroup} onOpenChange={() => setEditingTaxGroup(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">Edit Tax Group</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdateTaxSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tax Group Name *</label>
                <Input name="name" defaultValue={editingTaxGroup.name} required className="h-8 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">HSN / SAC Code *</label>
                <Input name="hsnSacCode" defaultValue={editingTaxGroup.hsnSacCode} required className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Default GST Rate (%) *</label>
                <Input name="defaultGstRate" type="number" step="0.01" defaultValue={editingTaxGroup.defaultGstRate} required className="h-8 text-xs font-mono" />
              </div>
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingTaxGroup(null)}>Cancel</Button>
                <Button type="submit" size="sm" className="bg-blue-600 text-white hover:bg-blue-700 font-semibold">Update Tax Group</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
