'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Printer, ArrowLeft, FileText, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UpiQrCode } from '@/components/ui/upi-qr-code';
import { formatCurrency, formatDate, numberToWordsINR } from '@/lib/utils';
import { PrintPageStyle } from '@/components/ui/print-page-style';

interface PrintInvoiceViewProps {
  invoice: any;
  company: any;
  initialLayout?: 'A4' | 'THERMAL';
  autoPrint?: boolean;
}

export function PrintInvoiceView({
  invoice,
  company,
  initialLayout = 'A4',
  autoPrint = false,
}: PrintInvoiceViewProps) {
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
            onClick={() => router.push('/invoices')}
            className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Invoices
          </Button>
          <div className="h-4 w-[1px] bg-slate-200" />
          <span className="text-xs font-mono font-bold text-slate-800">
            {invoice.invoiceNo} · {invoice.party?.name}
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
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs px-4"
          >
            <Printer className="h-4 w-4 mr-1.5" /> Print Tax Invoice
          </Button>
        </div>
      </div>

      {/* Printable Sheet Viewport */}
      <div className="py-6 print:py-0">
        {layout === 'THERMAL' ? (
          /* 80mm Thermal Receipt */
          <div ref={thermalContainerRef} className="thermal-receipt-container w-[76mm] max-w-[76mm] mx-auto p-3 bg-white text-black font-mono text-[10px] leading-tight border border-slate-300 rounded shadow-sm print:border-none print:shadow-none">
            <div className="text-center pb-2 border-b border-dashed border-black">
              <h3 className="font-extrabold text-sm uppercase tracking-tight">{company.companyName}</h3>
              <p className="text-[10px]">{company.address}, {company.city}</p>
              <p className="text-[10px] font-bold">GSTIN: {company.gstin} | PH: {company.phone}</p>
              <div className="inline-block mt-1 px-2 py-0.5 border border-black font-bold uppercase text-[10px]">
                {company.enableGatePassOnInvoice ? 'TAX INVOICE & GATE PASS' : invoice.docType.replace(/_/g, ' ')}
              </div>
            </div>

            <div className="py-2 border-b border-dashed border-black text-[10px] space-y-0.5">
              <div className="flex justify-between">
                <span>INV NO: <strong>{invoice.invoiceNo}</strong></span>
                <span>{formatDate(invoice.createdAt)}</span>
              </div>
              {company.enableGatePassOnInvoice && (
                <div className="bg-slate-100 p-1 border border-black/20 my-1 text-[9px] font-bold">
                  <p>DISPATCH: {invoice.dispatchType || 'OUTWARD GATE PASS'}</p>
                  <p>VEHICLE: {invoice.vehicleNo || 'TN 38 BE 4921'}</p>
                  <p>DRIVER: {invoice.driverName || 'R. Murugan'} ({invoice.driverPhone || '9842198765'})</p>
                </div>
              )}
              <div className="flex justify-between text-slate-700">
                <span>PERIOD:</span>
                <span>{formatDate(invoice.billingFrom)} - {formatDate(invoice.billingTo)}</span>
              </div>
              <div className="pt-1 mt-1 border-t border-dotted border-slate-300">
                <p className="font-bold uppercase text-[11px] truncate">{invoice.party?.name}</p>
                <p className="text-[10px] text-slate-600 truncate">{invoice.party?.address}</p>
                <p className="text-[10px]">GSTIN: {invoice.party?.gstin || 'Unregistered'}</p>
              </div>
            </div>

            <div className="py-2 border-b border-dashed border-black space-y-1.5 text-[10px]">
              <div className="flex justify-between font-bold border-b border-black pb-0.5 text-[9px] uppercase">
                <span>Item / Particulars</span>
                <span>Amount (₹)</span>
              </div>
              {invoice.lines.map((l: any, i: number) => (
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

            <div className="py-2 border-b border-dashed border-black text-[10px] space-y-1">
              <div className="flex justify-between">
                <span>Taxable Subtotal:</span>
                <span className="font-mono">₹{invoice.subtotal.toFixed(2)}</span>
              </div>
              {invoice.isInterState ? (
                <div className="flex justify-between">
                  <span>IGST:</span>
                  <span className="font-mono">₹{invoice.totalIgst.toFixed(2)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span>CGST:</span>
                    <span className="font-mono">₹{invoice.totalCgst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SGST:</span>
                    <span className="font-mono">₹{invoice.totalSgst.toFixed(2)}</span>
                  </div>
                </>
              )}
              {invoice.roundOff !== 0 && (
                <div className="flex justify-between text-[9px]">
                  <span>Round Off:</span>
                  <span className="font-mono">₹{invoice.roundOff.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs font-black border-t border-black pt-1">
                <span>GRAND TOTAL:</span>
                <span className="font-mono">₹{invoice.grandTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[10px] text-emerald-800 font-semibold">
                <span>Paid Amount:</span>
                <span className="font-mono">₹{invoice.paidAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] font-bold text-rose-800">
                <span>Balance Due:</span>
                <span className="font-mono">₹{(invoice.grandTotal - invoice.paidAmount).toFixed(2)}</span>
              </div>
              <p className="text-[8px] text-slate-600 pt-1 font-sans italic">
                {numberToWordsINR(invoice.grandTotal)}
              </p>
            </div>

            <div className="py-2 border-b border-dashed border-black text-[9px] space-y-1">
              <p className="font-bold uppercase">Payment Remittance & Instant UPI:</p>
              {company.upiId && (
                <div className="flex flex-col items-center justify-center my-1.5 p-1 bg-white border border-black rounded-xs">
                  <UpiQrCode
                    upiId={company.upiId}
                    payeeName={company.companyName}
                    amount={invoice.grandTotal - invoice.paidAmount > 0 ? invoice.grandTotal - invoice.paidAmount : invoice.grandTotal}
                    transactionNote={invoice.invoiceNo}
                    size={80}
                    showLabel={false}
                  />
                  <p className="text-[8px] font-mono font-bold mt-0.5">SCAN TO PAY VIA UPI</p>
                </div>
              )}
              <p>Bank: {company.bankName} | A/C: {company.accountNo}</p>
              <p>IFSC: {company.ifsc} | UPI: {company.upiId}</p>
            </div>

            <div className="pt-4 pb-1 text-center text-[9px] space-y-2">
              <p className="text-[8px] text-slate-500">Thank you for your business!</p>
              <div className="flex justify-between pt-3 text-[9px]">
                <span>Customer Sign</span>
                <span>For {company.companyName}</span>
              </div>
            </div>
          </div>
        ) : (
          /* A4 Standard Sheet */
          <div className="a4-print-document mx-auto p-10 bg-white text-slate-900 shadow-xl border border-slate-200 text-xs flex flex-col justify-between my-2 print:border-none print:shadow-none print:my-0">
            <div className="space-y-4">
              <div className="text-center pb-3 border-b-2 border-slate-800">
                <h3 className="font-extrabold text-xl uppercase tracking-tight text-slate-900">{company.companyName}</h3>
                <p className="text-xs text-slate-600">{company.address}, {company.city} - {company.stateCode}</p>
                <p className="text-xs font-mono font-semibold text-slate-700">
                  GSTIN: {company.gstin} | PAN: {company.pan} | PH: {company.phone}
                </p>
                <div className="inline-block mt-2 px-5 py-1 bg-slate-100 border border-slate-400 rounded font-black uppercase tracking-wider text-xs text-slate-900">
                  {company.enableGatePassOnInvoice ? 'TAX INVOICE-CUM-DELIVERY CHALLAN & GATE PASS' : invoice.docType.replace(/_/g, ' ')}
                </div>
              </div>

              {/* Unified Gate Pass & Dispatch Logistics Section (When Enabled) */}
              {company.enableGatePassOnInvoice && (
                <div className="bg-slate-50 border border-slate-300 rounded p-3 text-xs">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 mb-2">
                    <span className="font-bold text-slate-800 uppercase text-[11px] flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-600 inline-block" />
                      Yard Dispatch &amp; Gate Pass Clearance
                    </span>
                    <span className="font-mono text-[10px] text-slate-600">
                      Pass Mode: <strong>{invoice.dispatchType || 'OUTWARD GATE PASS'}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 font-mono text-[11px]">
                    <div>
                      <span className="text-slate-500 font-sans block text-[10px]">Vehicle / Lorry No:</span>
                      <strong className="text-slate-900">{invoice.vehicleNo || 'TN 38 BE 4921 (Yard Truck)'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-sans block text-[10px]">Driver Name:</span>
                      <strong className="text-slate-900">{invoice.driverName || 'R. Murugan'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-sans block text-[10px]">Driver Contact:</span>
                      <strong className="text-slate-900">{invoice.driverPhone || '+91 98421 98765'}</strong>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-xs">
                <div>
                  <p><span className="font-semibold text-slate-600">Invoice No:</span> <strong className="font-mono text-slate-900">{invoice.invoiceNo}</strong></p>
                  <p><span className="font-semibold text-slate-600">Invoice Date:</span> <span className="font-mono">{formatDate(invoice.createdAt)}</span></p>
                  <p><span className="font-semibold text-slate-600">Billing Period:</span> <span className="font-mono">{formatDate(invoice.billingFrom)} to {formatDate(invoice.billingTo)}</span></p>
                  <p><span className="font-semibold text-slate-600">Place of Supply:</span> <span className="font-mono">{invoice.isInterState ? 'Kerala (32)' : 'Tamil Nadu (33)'}</span></p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 uppercase text-sm">{invoice.party?.name}</p>
                  <p className="text-slate-600">{invoice.party?.address}</p>
                  <p><span className="font-semibold text-slate-600">GSTIN:</span> <span className="font-mono">{invoice.party?.gstin || 'Unregistered'}</span></p>
                  <p><span className="font-semibold text-slate-600">State:</span> <span className="font-mono">{invoice.party?.stateCode === '33' ? 'Tamil Nadu (33)' : 'Kerala (32)'}</span></p>
                </div>
              </div>

              <table className="w-full text-left my-4 border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-300 bg-slate-100 font-bold text-slate-800">
                    <th className="py-2 px-2.5">#</th>
                    <th className="py-2 px-2.5">Description</th>
                    <th className="py-2 px-2.5">HSN/SAC</th>
                    <th className="py-2 px-2.5 text-right">Qty</th>
                    <th className="py-2 px-2.5 text-right">Days</th>
                    <th className="py-2 px-2.5 text-right">Rate (₹)</th>
                    <th className="py-2 px-2.5 text-right">Taxable (₹)</th>
                    <th className="py-2 px-2 text-center">GST %</th>
                    <th className="py-2 px-2.5 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {invoice.lines.map((l: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="py-2 px-2.5">{i + 1}</td>
                      <td className="py-2 px-2.5 font-sans font-semibold text-slate-900">{l.description}</td>
                      <td className="py-2 px-2.5">{l.hsnSacCode}</td>
                      <td className="py-2 px-2.5 text-right">{l.qty}</td>
                      <td className="py-2 px-2.5 text-right">{l.days}</td>
                      <td className="py-2 px-2.5 text-right">{formatCurrency(l.rate)}</td>
                      <td className="py-2 px-2.5 text-right">{formatCurrency(l.taxableAmount)}</td>
                      <td className="py-2 px-2 text-center">{l.appliedGstPct}%</td>
                      <td className="py-2 px-2.5 text-right font-bold text-slate-900">{formatCurrency(l.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-4 pt-6">
              <div className="grid grid-cols-2 gap-4 pt-3 border-t-2 border-slate-300 font-mono text-xs">
                <div className="flex items-start gap-4">
                  {company.upiId && (
                    <div className="shrink-0 bg-white p-1.5 border border-slate-300 rounded shadow-xs text-center">
                      <UpiQrCode
                        upiId={company.upiId}
                        payeeName={company.companyName}
                        amount={invoice.grandTotal - invoice.paidAmount > 0 ? invoice.grandTotal - invoice.paidAmount : invoice.grandTotal}
                        transactionNote={invoice.invoiceNo}
                        size={85}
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
                    <p className="text-[10px] text-emerald-700 font-semibold mt-1 font-sans">GPay · PhonePe · Paytm · BHIM</p>
                  </div>
                </div>

                <div className="space-y-1.5 text-right">
                  <p><span className="text-slate-600 font-sans">Subtotal: </span>{formatCurrency(invoice.subtotal)}</p>
                  {invoice.isInterState ? (
                    <p><span className="text-slate-600 font-sans">IGST: </span>{formatCurrency(invoice.totalIgst)}</p>
                  ) : (
                    <>
                      <p><span className="text-slate-600 font-sans">CGST: </span>{formatCurrency(invoice.totalCgst)}</p>
                      <p><span className="text-slate-600 font-sans">SGST: </span>{formatCurrency(invoice.totalSgst)}</p>
                    </>
                  )}
                  <p><span className="text-slate-600 font-sans">Round Off: </span>{formatCurrency(invoice.roundOff)}</p>
                  <p className="text-base font-bold text-slate-900 border-t border-slate-300 pt-1">
                    <span className="font-sans">Grand Total: </span>{formatCurrency(invoice.grandTotal)}
                  </p>
                  <div className="pt-2 text-xs">
                    <p className="text-emerald-700 font-semibold">
                      <span className="font-sans">Paid: </span>{formatCurrency(invoice.paidAmount)}
                    </p>
                    <p className="text-rose-700 font-bold">
                      <span className="font-sans">Balance Due: </span>{formatCurrency(invoice.grandTotal - invoice.paidAmount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Amount in Words */}
              <div className="py-2.5 px-3 bg-slate-50 border border-slate-200 rounded text-xs">
                <span className="font-semibold text-slate-700">Amount in Words: </span>
                <span className="font-mono font-bold text-slate-900">{numberToWordsINR(invoice.grandTotal)}</span>
              </div>

              {/* Terms & Conditions */}
              {company.termsAndConditions && (
                <div className="text-[10px] text-slate-600 border border-slate-200 rounded p-2.5 bg-white space-y-1">
                  <p className="font-bold uppercase tracking-wider text-slate-700 text-[10px]">Terms & Conditions:</p>
                  <p className="whitespace-pre-line leading-relaxed text-slate-600">{company.termsAndConditions}</p>
                </div>
              )}

              {company.enableGatePassOnInvoice ? (
                <div className="pt-6 grid grid-cols-4 gap-4 text-center text-xs text-slate-600 border-t border-slate-200 mt-4">
                  <div>
                    <div className="w-28 mx-auto border-b border-slate-400 mb-1" />
                    <span className="font-sans font-semibold text-[10px] block">Driver Signature</span>
                    <span className="text-[9px] text-slate-400 font-mono">Acknowledged Cargo</span>
                  </div>
                  <div>
                    <div className="w-28 mx-auto border-b border-slate-400 mb-1" />
                    <span className="font-sans font-semibold text-[10px] block">Yard Security Outward</span>
                    <span className="text-[9px] text-slate-400 font-mono">Gate Checked</span>
                  </div>
                  <div>
                    <div className="w-28 mx-auto border-b border-slate-400 mb-1" />
                    <span className="font-sans font-semibold text-[10px] block">Receiver / Site Engineer</span>
                    <span className="text-[9px] text-slate-400 font-mono">Received at Site</span>
                  </div>
                  <div>
                    <div className="w-28 mx-auto border-b border-slate-400 mb-1" />
                    <span className="font-sans font-semibold text-[10px] block">For {company.companyName}</span>
                    <span className="text-[9px] text-slate-400 font-mono">Authorised Signatory</span>
                  </div>
                </div>
              ) : (
                <div className="pt-8 flex justify-between items-end text-xs text-slate-600 border-t border-slate-200 mt-4">
                  <div className="text-center">
                    <div className="w-36 border-b border-slate-400 mb-1" />
                    <span className="font-sans font-semibold">Customer Signature</span>
                  </div>
                  <div className="text-center">
                    <div className="w-40 border-b border-slate-400 mb-1" />
                    <span className="font-sans font-semibold">For {company.companyName}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
