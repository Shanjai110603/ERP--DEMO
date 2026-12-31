'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Printer, ArrowLeft, FileText, Receipt, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UpiQrCode } from '@/components/ui/upi-qr-code';
import { formatCurrency, formatDate } from '@/lib/utils';
import { PrintPageStyle } from '@/components/ui/print-page-style';

interface PrintQuotationViewProps {
  quotation: any;
  company: any;
  initialLayout?: 'A4' | 'THERMAL';
  autoPrint?: boolean;
}

export function PrintQuotationView({
  quotation,
  company,
  initialLayout = 'A4',
  autoPrint = false,
}: PrintQuotationViewProps) {
  const router = useRouter();
  const [layout, setLayout] = React.useState<'A4' | 'THERMAL'>(initialLayout);
  const thermalContainerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [autoPrint]);

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white text-slate-900">
      <PrintPageStyle layout={layout} containerRef={thermalContainerRef} />
      {/* Top Floating Control Bar - Hidden During Print */}
      <div className="no-print sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-3 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/quotations')}
            className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Quotations
          </Button>
          <div className="h-4 w-[1px] bg-slate-200" />
          <span className="text-xs font-mono font-bold text-slate-800">
            {quotation.quoteNumber} · {quotation.party?.name}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <button
              onClick={() => setLayout('A4')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                layout === 'A4'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5 inline mr-1" /> A4 Standard
            </button>
            <button
              onClick={() => setLayout('THERMAL')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                layout === 'THERMAL'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Receipt className="h-3.5 w-3.5 inline mr-1" /> 80mm Thermal
            </button>
          </div>

          <Button
            size="sm"
            onClick={() => window.print()}
            className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold shadow-xs px-4"
          >
            <Printer className="h-4 w-4 mr-1.5" /> Print Rate Agreement
          </Button>
        </div>
      </div>

      {/* Printable Sheet Viewport */}
      <div className="py-6 print:py-0">
        {layout === 'THERMAL' ? (
          /* 80mm Thermal Receipt */
          <div ref={thermalContainerRef} className="thermal-receipt-container w-[76mm] max-w-[76mm] mx-auto p-3 bg-white text-black font-mono text-[10px] leading-tight border border-slate-300 rounded shadow-sm print:border-none print:shadow-none">
            <div className="text-center pb-2 border-b border-dashed border-black">
              <h3 className="font-extrabold text-xs uppercase">{company.companyName || 'ERP Demo Model'}</h3>
              <p className="text-[9px]">{company.address}, {company.city}</p>
              <p className="text-[9px]">GSTIN: {company.gstin} | PH: {company.phone}</p>
              <p className="font-bold text-[10px] mt-1 border-t border-dashed border-black pt-1">
                EQUIPMENT HIRE RATE QUOTE
              </p>
            </div>

            <div className="py-2 border-b border-dashed border-black text-[9px] space-y-0.5">
              <div className="flex justify-between">
                <span>QUOTE: <strong>{quotation.quoteNumber}</strong></span>
                <span>{formatDate(quotation.date)}</span>
              </div>
              <div className="flex justify-between">
                <span>TO: <strong>{quotation.party?.name}</strong></span>
              </div>
              {quotation.party?.phone && <div>PH: {quotation.party?.phone}</div>}
            </div>

            <table className="w-full text-left my-2 border-collapse text-[9px]">
              <thead>
                <tr className="border-b border-dashed border-black">
                  <th className="py-0.5">ITEM</th>
                  <th className="py-0.5 text-right">QTY</th>
                  <th className="py-0.5 text-right">RATE/D</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dotted divide-gray-400">
                {quotation.lines.map((l: any, i: number) => (
                  <tr key={i}>
                    <td className="py-1">
                      <div className="font-bold">{l.item?.name}</div>
                      <div className="text-[8px] text-gray-600">Min {l.minRentalDays}d · ₹{l.agreedMonthlyRate}/mo</div>
                    </td>
                    <td className="py-1 text-right font-bold">{l.qty}</td>
                    <td className="py-1 text-right font-bold">₹{l.agreedDailyRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="py-2 border-t border-dashed border-black space-y-1 text-[9px]">
              <div className="flex justify-between">
                <span>Caution Deposit Req:</span>
                <span className="font-bold">{formatCurrency(quotation.cautionDeposit)}</span>
              </div>
              <div className="flex justify-between">
                <span>Est. Transport Fee:</span>
                <span>{formatCurrency(quotation.transportFee)}</span>
              </div>
              {company.upiId && quotation.cautionDeposit > 0 && (
                <div className="text-center pt-2">
                  <div className="flex justify-center">
                    <UpiQrCode
                      upiId={company.upiId}
                      payeeName={company.companyName}
                      amount={quotation.cautionDeposit}
                      transactionNote={`Deposit ${quotation.quoteNumber}`}
                      size={65}
                      showLabel={false}
                    />
                  </div>
                  <p className="text-[8px] font-bold mt-0.5">Scan to Pay Caution Deposit</p>
                </div>
              )}
            </div>

            <div className="text-center pt-3 border-t border-dashed border-black text-[8px] space-y-1">
              <p>Rates valid for 15 days from quote date.</p>
              <p className="font-bold">Authorized Signatory / Contractor Copy</p>
            </div>
          </div>
        ) : (
          /* A4 Standard Sheet (210mm x 297mm) */
          <div className="a4-print-document mx-auto p-10 bg-white text-slate-900 shadow-xl border border-slate-200 text-xs flex flex-col justify-between my-2 print:border-none print:shadow-none print:my-0">
            <div className="space-y-4">
              <div className="text-center pb-3 border-b-2 border-slate-800">
                <h3 className="font-extrabold text-xl uppercase tracking-tight text-slate-900">
                  {company.companyName || 'ERP Demo Model'}
                </h3>
                <p className="text-xs text-slate-600">{company.address}, {company.city} - {company.stateCode}</p>
                <p className="text-xs font-mono font-semibold text-slate-700">
                  GSTIN: {company.gstin} | PH: {company.phone}
                </p>
                <div className="inline-block mt-2 px-5 py-1 bg-slate-100 border border-slate-400 rounded font-black uppercase tracking-wider text-xs text-slate-900">
                  EQUIPMENT HIRE RATE QUOTATION & AGREEMENT
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-xs">
                <div>
                  <p><span className="font-semibold text-slate-600">Quotation No:</span> <strong className="font-mono text-slate-900">{quotation.quoteNumber}</strong></p>
                  <p><span className="font-semibold text-slate-600">Date:</span> <span className="font-mono">{formatDate(quotation.date)}</span></p>
                  {quotation.validUntil && (
                    <p><span className="font-semibold text-slate-600">Valid Until:</span> <span className="font-mono">{formatDate(quotation.validUntil)}</span></p>
                  )}
                </div>
                <div>
                  <p className="font-bold text-slate-900 uppercase text-sm">{quotation.party?.name}</p>
                  <p className="text-slate-600">{quotation.party?.address}</p>
                  <p><span className="font-semibold text-slate-600">Phone:</span> {quotation.party?.phone}</p>
                  {quotation.party?.gstin && <p><span className="font-semibold text-slate-600">GSTIN:</span> <span className="font-mono">{quotation.party?.gstin}</span></p>}
                </div>
              </div>

              <table className="w-full text-left my-4 border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-300 bg-slate-100 font-bold text-slate-800">
                    <th className="py-2 px-2.5">#</th>
                    <th className="py-2 px-2.5">Equipment Description</th>
                    <th className="py-2 px-2 text-center">Unit</th>
                    <th className="py-2 px-2.5 text-right">Quoted Qty</th>
                    <th className="py-2 px-2.5 text-right">Agreed Daily (₹)</th>
                    <th className="py-2 px-2.5 text-right">Agreed Monthly (₹)</th>
                    <th className="py-2 px-2 text-center">Min Days</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {quotation.lines.map((l: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="py-2 px-2.5">{i + 1}</td>
                      <td className="py-2 px-2.5 font-sans font-semibold text-slate-900">{l.item?.name}</td>
                      <td className="py-2 px-2 text-center font-sans text-slate-600">{l.item?.unit || 'NOS'}</td>
                      <td className="py-2 px-2.5 text-right font-bold text-slate-900">{l.qty}</td>
                      <td className="py-2 px-2.5 text-right font-bold text-slate-900">{formatCurrency(l.agreedDailyRate)}</td>
                      <td className="py-2 px-2.5 text-right font-bold text-slate-900">{formatCurrency(l.agreedMonthlyRate)}</td>
                      <td className="py-2 px-2 text-center text-slate-700">{l.minRentalDays}d</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-4 pt-6">
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-200 font-mono text-xs">
                <div className="flex items-start gap-3">
                  {company.upiId && quotation.cautionDeposit > 0 && (
                    <div className="shrink-0 bg-white p-1.5 border border-slate-300 rounded shadow-xs text-center">
                      <UpiQrCode
                        upiId={company.upiId}
                        payeeName={company.companyName}
                        amount={quotation.cautionDeposit}
                        transactionNote={`Deposit ${quotation.quoteNumber}`}
                        size={80}
                        showLabel={false}
                      />
                      <p className="text-[8px] font-sans font-bold text-slate-700 mt-1 uppercase">Caution Deposit UPI</p>
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-slate-800 font-sans">Commercial Terms & Conditions:</p>
                    <p className="text-slate-600 text-[11px] font-sans">• Transport & loading/unloading (Hamali) at actuals.</p>
                    <p className="text-slate-600 text-[11px] font-sans">• Minimum hire billing period applies per agreed schedule.</p>
                    <p className="text-slate-600 text-[11px] font-sans">• Damages/Shortages charged per standard replacement schedule.</p>
                  </div>
                </div>
                <div className="space-y-1.5 text-right">
                  <p className="text-sm">
                    <span className="text-slate-600 font-sans">Required Caution Deposit: </span>
                    <strong className="text-emerald-700">{formatCurrency(quotation.cautionDeposit)}</strong>
                  </p>
                  <p className="text-xs">
                    <span className="text-slate-600 font-sans">Est. Transport Fee: </span>
                    <span className="font-bold">{formatCurrency(quotation.transportFee)}</span>
                  </p>
                  {company.upiId && (
                    <p className="text-[11px] text-slate-500 font-sans">
                      Pay via UPI: <span className="font-mono font-bold text-slate-800">{company.upiId}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-10 flex justify-between items-end text-xs text-slate-600 border-t border-slate-200 mt-6">
                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1" />
                  <span className="font-sans font-semibold">Contractor Acceptance</span>
                </div>
                <div className="text-center">
                  <div className="w-40 border-b border-slate-400 mb-1" />
                  <span className="font-sans font-semibold">For {company.companyName || 'ERP Demo Model'}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
