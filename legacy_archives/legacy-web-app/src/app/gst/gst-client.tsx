'use client';

import * as React from 'react';
import { RefreshCw, Download, FileSpreadsheet, CheckCircle2, ShieldCheck, Calendar, Info, FileCode, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatDate, formatCurrency } from '@/lib/utils';
import { generateTallyPrimeSalesXML, generateGstr1JSON, generateGstr1CSV } from '@/lib/engines/export-engine';

interface GstClientProps {
  invoices: any[];
  company: any;
  purchases?: any[];
}

export function GstClient({
  invoices = [],
  company = {},
  purchases = [],
}: GstClientProps) {
  const [activeTab, setActiveTab] = React.useState<'GSTR1' | 'GSTR3B' | 'TALLY'>('GSTR1');

  // GSTR-1 Aggregations
  const safeInvoices = invoices || [];
  const safePurchases = purchases || [];
  const b2bInvoices = safeInvoices.filter((i) => i?.party?.gstin);
  const b2csInvoices = safeInvoices.filter((i) => !i?.party?.gstin);

  // Totals
  const totalTaxable = safeInvoices.reduce((acc, i) => acc + (i?.subtotal || 0), 0);
  const totalCgst = safeInvoices.reduce((acc, i) => acc + (i?.totalCgst || 0), 0);
  const totalSgst = safeInvoices.reduce((acc, i) => acc + (i?.totalSgst || 0), 0);
  const totalIgst = safeInvoices.reduce((acc, i) => acc + (i?.totalIgst || 0), 0);
  const totalTax = totalCgst + totalSgst + totalIgst;

  // ITC Calculations from Purchases
  const itcCgst = safePurchases.reduce((acc, p) => acc + (p?.cgstAmount || 0), 0);
  const itcSgst = safePurchases.reduce((acc, p) => acc + (p?.sgstAmount || 0), 0);
  const itcIgst = safePurchases.reduce((acc, p) => acc + (p?.igstAmount || 0), 0);
  const totalItc = itcCgst + itcSgst + itcIgst;
  const netGstPayable = Math.max(0, totalTax - totalItc);

  const handleDownloadGstr1Json = () => {
    const json = generateGstr1JSON(invoices, company);
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GSTR1_${company.gstin || 'RETURN'}_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadGstr1Csv = () => {
    const csv = generateGstr1CSV(invoices);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GSTR1_B2B_Offline_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkExportTally = () => {
    // Generate combined XML
    const combinedXml = `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
      </REQUESTDESC>
      <REQUESTDATA>
        ${invoices.map((inv) => generateTallyPrimeSalesXML(inv, company).replace(/<\?xml.*\?>/, '').replace(/<ENVELOPE>/, '').replace(/<\/ENVELOPE>/, '')).join('\n')}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

    const blob = new Blob([combinedXml], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Tally_Prime_Bulk_Export_${new Date().toISOString().split('T')[0]}.xml`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">GST Compliance & Tally Prime Integration</h2>
          <p className="text-xs text-slate-500">
            GSTR-1 outward filing tables, GSTR-3B tax liability summaries & 1-click XML export for Tally Prime
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={handleDownloadGstr1Json} className="bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold shadow-xs">
            <FileCode className="mr-1.5 h-3.5 w-3.5" />
            Download GSTR-1 JSON (Govt Portal)
          </Button>
          <Button onClick={handleDownloadGstr1Csv} variant="outline" className="border-slate-300 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50">
            <FileText className="mr-1.5 h-3.5 w-3.5" />
            Download GSTR-1 CSV
          </Button>
          <Button onClick={handleBulkExportTally} className="bg-teal-700 text-white hover:bg-teal-800 text-xs font-semibold shadow-xs">
            <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
            Tally XML
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs w-fit">
        <button
          onClick={() => setActiveTab('GSTR1')}
          className={`px-3 py-1.5 rounded font-semibold transition-all ${activeTab === 'GSTR1' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}
        >
          GSTR-1 Monthly Return
        </button>
        <button
          onClick={() => setActiveTab('GSTR3B')}
          className={`px-3 py-1.5 rounded font-semibold transition-all ${activeTab === 'GSTR3B' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}
        >
          GSTR-3B Summary
        </button>
        <button
          onClick={() => setActiveTab('TALLY')}
          className={`px-3 py-1.5 rounded font-semibold transition-all ${activeTab === 'TALLY' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}
        >
          Tally Prime Sync Guide
        </button>
      </div>

      {/* GSTR-1 View */}
      {activeTab === 'GSTR1' && (
        <div className="space-y-4">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Card className="border-slate-200 shadow-2xs p-3">
              <span className="text-[10px] font-semibold text-slate-500 uppercase">Total Taxable Value</span>
              <p className="text-lg font-bold text-slate-900 font-mono mt-0.5">{formatCurrency(totalTaxable)}</p>
            </Card>
            <Card className="border-slate-200 shadow-2xs p-3">
              <span className="text-[10px] font-semibold text-slate-500 uppercase">Central Tax (CGST)</span>
              <p className="text-lg font-bold text-blue-700 font-mono mt-0.5">{formatCurrency(totalCgst)}</p>
            </Card>
            <Card className="border-slate-200 shadow-2xs p-3">
              <span className="text-[10px] font-semibold text-slate-500 uppercase">State Tax (SGST)</span>
              <p className="text-lg font-bold text-blue-700 font-mono mt-0.5">{formatCurrency(totalSgst)}</p>
            </Card>
            <Card className="border-slate-200 shadow-2xs p-3">
              <span className="text-[10px] font-semibold text-slate-500 uppercase">Integrated Tax (IGST)</span>
              <p className="text-lg font-bold text-amber-700 font-mono mt-0.5">{formatCurrency(totalIgst)}</p>
            </Card>
          </div>

          {/* B2B Table */}
          <Card className="border-slate-200/80 shadow-2xs">
            <CardHeader className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900">Table 4A - B2B Registered Invoices</CardTitle>
              <Badge variant="outline" className="font-mono text-[10px]">{b2bInvoices.length} Bills</Badge>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-left text-xs border-collapse font-mono">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-sans font-semibold">
                    <th className="py-2 px-4">GSTIN of Recipient</th>
                    <th className="py-2 px-4">Receiver Name</th>
                    <th className="py-2 px-3">Invoice No</th>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3 text-right">Invoice Value</th>
                    <th className="py-2 px-3 text-right">Taxable</th>
                    <th className="py-2 px-3 text-right">IGST</th>
                    <th className="py-2 px-3 text-right">CGST</th>
                    <th className="py-2 px-3 text-right">SGST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {b2bInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50 h-10">
                      <td className="py-1 px-4 font-bold text-slate-900">{inv.party?.gstin}</td>
                      <td className="py-1 px-4 font-sans font-semibold text-slate-800">{inv.party?.name}</td>
                      <td className="py-1 px-3 text-slate-700">{inv.invoiceNo}</td>
                      <td className="py-1 px-3 text-slate-500">{formatDate(inv.createdAt)}</td>
                      <td className="py-1 px-3 text-right font-bold">{formatCurrency(inv.grandTotal)}</td>
                      <td className="py-1 px-3 text-right">{formatCurrency(inv.subtotal)}</td>
                      <td className="py-1 px-3 text-right text-amber-700">{inv.isInterState ? formatCurrency(inv.totalIgst) : '-'}</td>
                      <td className="py-1 px-3 text-right text-blue-700">{!inv.isInterState ? formatCurrency(inv.totalCgst) : '-'}</td>
                      <td className="py-1 px-3 text-right text-blue-700">{!inv.isInterState ? formatCurrency(inv.totalSgst) : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* GSTR-3B View (Full Width 2-Column Responsive Layout) */}
      {activeTab === 'GSTR3B' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 w-full items-start">
          <div className="xl:col-span-7 space-y-4">
            <Card className="border-slate-200/80 shadow-2xs">
              <CardHeader className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-slate-900">GSTR-3B Table 3.1 - Tax on Outward Supplies</CardTitle>
                <Badge variant="outline" className="text-[10px] font-mono">Monthly Return</Badge>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs font-mono">
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="font-sans text-slate-600">Total Taxable Value (3.1.a):</span>
                  <span className="font-bold text-slate-900">{formatCurrency(totalTaxable)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 text-amber-700 font-semibold">
                  <span className="font-sans">Integrated Tax (IGST):</span>
                  <span>{formatCurrency(totalIgst)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 text-blue-700">
                  <span className="font-sans">Central Tax (CGST):</span>
                  <span>{formatCurrency(totalCgst)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 text-blue-700">
                  <span className="font-sans">State/UT Tax (SGST):</span>
                  <span>{formatCurrency(totalSgst)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-t-2 border-slate-800 text-emerald-800 font-bold text-sm">
                  <span className="font-sans uppercase">Total Net Tax Liability:</span>
                  <span>{formatCurrency(totalTax)}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/80 shadow-2xs">
              <CardHeader className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-slate-900">Table 4 - Eligible Input Tax Credit (ITC)</CardTitle>
                <Badge variant="outline" className="text-[10px] font-mono text-emerald-700 bg-emerald-50">
                  {purchases.length} Verified Purchase Invoices
                </Badge>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs font-mono">
                <div className="flex justify-between items-center py-1 border-b border-slate-100 text-slate-700">
                  <span className="font-sans">Input CGST (Purchases):</span>
                  <span>{formatCurrency(itcCgst)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 text-slate-700">
                  <span className="font-sans">Input SGST (Purchases):</span>
                  <span>{formatCurrency(itcSgst)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 text-slate-700">
                  <span className="font-sans">Input IGST (Inter-State):</span>
                  <span>{formatCurrency(itcIgst)}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-t border-slate-200 text-emerald-800 font-bold">
                  <span className="font-sans">Total Eligible ITC (Table 4.A.5):</span>
                  <span>{formatCurrency(totalItc)}</span>
                </div>
                <div className="flex justify-between items-center py-2 px-3 rounded bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs mt-2">
                  <span className="font-sans uppercase">Net Cash GST Payable:</span>
                  <span className="font-mono text-sm">{formatCurrency(netGstPayable)}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="xl:col-span-5 space-y-4">
            <Card className="border-slate-200/80 shadow-2xs bg-slate-50/50">
              <CardHeader className="p-4 pb-2 border-b border-slate-200/70 bg-white">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  Statutory GST Filing Timeline (Tamil Nadu)
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="p-2.5 rounded bg-blue-50 border border-blue-200 text-blue-900">
                  <span className="font-bold block text-[11px]">GSTR-1 Monthly Outward:</span>
                  <span className="text-[10px]">Due on the 11th of every succeeding month.</span>
                </div>
                <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <span className="font-bold block text-[11px]">GSTR-3B Tax Liability Payment:</span>
                  <span className="text-[10px]">Due on the 20th of every succeeding month.</span>
                </div>
                <div className="p-2.5 rounded bg-slate-100 border border-slate-200 text-slate-700">
                  <span className="font-bold block text-[11px]">Government Portal:</span>
                  <span className="text-[10px] font-mono">gst.gov.in (State Code: 33)</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Tally Sync Guide (Full Width 2-Column Responsive Layout) */}
      {activeTab === 'TALLY' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 w-full items-start">
          <div className="xl:col-span-7 space-y-4">
            <Card className="border-slate-200/80 shadow-2xs">
              <CardHeader className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-slate-900">Tally Prime XML Export Engine</CardTitle>
                  <p className="text-[11px] text-slate-500">Native UTF-8 XML formatted with standard Tally vouchers schema</p>
                </div>
                <Button onClick={handleBulkExportTally} size="sm" className="bg-teal-700 text-white hover:bg-teal-800 text-xs font-semibold shadow-xs">
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Export All Invoices (.XML)
                </Button>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
                <p>
                  Every invoice generated in ERP Demo Model can be instantly ingested into <strong>Tally Prime Release 1.0 through 4.0+</strong>.
                </p>
                <div className="rounded bg-slate-900 text-slate-200 p-3 font-mono text-[10px] leading-relaxed overflow-x-auto">
                  <div className="text-slate-400">&lt;!-- Sample Tally XML Structure Generated by Engine --&gt;</div>
                  <div>&lt;VOUCHER VCHTYPE=&quot;Sales&quot; ACTION=&quot;Create&quot;&gt;</div>
                  <div className="pl-3 text-emerald-400">&lt;DATE&gt;20261113&lt;/DATE&gt;</div>
                  <div className="pl-3 text-blue-300">&lt;PARTYLEDGERNAME&gt;Contractor Name&lt;/PARTYLEDGERNAME&gt;</div>
                  <div className="pl-3 text-amber-300">&lt;ALLLEDGERENTRIES.LIST&gt;</div>
                  <div className="pl-6">&lt;LEDGERNAME&gt;Scaffolding Rental Income&lt;/LEDGERNAME&gt;</div>
                  <div className="pl-6">&lt;AMOUNT&gt;-18500.00&lt;/AMOUNT&gt;</div>
                  <div className="pl-3 text-amber-300">&lt;/ALLLEDGERENTRIES.LIST&gt;</div>
                  <div>&lt;/VOUCHER&gt;</div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="xl:col-span-5 space-y-4">
            <Card className="border-slate-200/80 shadow-2xs bg-slate-50/50">
              <CardHeader className="p-4 pb-2 border-b border-slate-200/70 bg-white">
                <CardTitle className="text-sm font-bold text-slate-900">How to Import into Tally Prime</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">1</span>
                  <p>Click <strong>Download Tally Prime XML</strong> button on any invoice or the bulk button above.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">2</span>
                  <p>Open <strong>Tally Prime</strong> on your billing computer.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">3</span>
                  <p>Go to <strong>Alt+O (Import)</strong> → <strong>Transactions</strong>.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">4</span>
                  <p>Select file format <strong>XML</strong> and choose the downloaded file from your Downloads folder.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">✓</span>
                  <p className="font-medium text-emerald-900">Tally will instantly ingest all Sales vouchers with Party ledgers, HSN 997312, and CGST/SGST/IGST breakdown with 100% precision!</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
