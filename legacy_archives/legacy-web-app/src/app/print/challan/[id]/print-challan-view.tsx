'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Printer, ArrowLeft, FileText, Receipt, PenTool, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SignaturePad, SignatureData } from '@/components/ui/signature-pad';
import { signChallanAction } from '@/actions/challans';
import { formatDate } from '@/lib/utils';
import { PrintPageStyle } from '@/components/ui/print-page-style';

interface PrintChallanViewProps {
  challan: any;
  company: any;
  initialLayout?: 'A4' | 'THERMAL';
  autoPrint?: boolean;
}

export function PrintChallanView({
  challan: initialChallan,
  company,
  initialLayout = 'A4',
  autoPrint = false,
}: PrintChallanViewProps) {
  const router = useRouter();
  const [challan, setChallan] = React.useState<any>(initialChallan);
  const [layout, setLayout] = React.useState<'A4' | 'THERMAL'>(initialLayout);
  const thermalContainerRef = React.useRef<HTMLDivElement>(null);
  const [isSigningOpen, setIsSigningOpen] = React.useState(false);
  const [quickSignature, setQuickSignature] = React.useState<SignatureData | null>(null);
  const [isSavingSign, setIsSavingSign] = React.useState(false);
  const [signError, setSignError] = React.useState<string | null>(null);

  // Sync state if props change
  React.useEffect(() => {
    setChallan(initialChallan);
  }, [initialChallan]);

  React.useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [autoPrint]);

  const signature = challan.receiverSignature || challan.driverSignature;
  const signerName = challan.receiverName || challan.driverName || 'Driver / Carrier';
  const signedAtDate = challan.signedAt;

  async function handleSaveSignature() {
    if (!quickSignature) return;
    setIsSavingSign(true);
    setSignError(null);
    try {
      const res = await signChallanAction(challan.id, {
        receiverSignature: quickSignature.signatureDataUrl,
        receiverName: quickSignature.signerName || challan.driverName || 'Driver',
        receiverPhone: quickSignature.signerPhone || challan.driverPhone || null,
      });

      if (res.success) {
        setChallan((prev: any) => ({
          ...prev,
          receiverSignature: quickSignature.signatureDataUrl,
          receiverName: quickSignature.signerName || prev.driverName || 'Driver',
          receiverPhone: quickSignature.signerPhone || prev.driverPhone || null,
          signedAt: new Date().toISOString(),
        }));
        setIsSigningOpen(false);
        setQuickSignature(null);
        router.refresh();
      } else {
        setSignError(res.error || 'Failed to save signature');
      }
    } catch (err: any) {
      setSignError(err.message || 'Error occurred while saving signature');
    } finally {
      setIsSavingSign(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white text-slate-900">
      <PrintPageStyle layout={layout} containerRef={thermalContainerRef} />
      {/* Top Floating Control Bar - Hidden During Print */}
      <div className="no-print sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-3 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/challans')}
            className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Challans
          </Button>
          <div className="h-4 w-[1px] bg-slate-200" />
          <span className="text-xs font-mono font-bold text-slate-800">
            {challan.dcNumber} · {challan.party?.name} ({challan.type})
          </span>
          {signature ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Digitally Signed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
              Signature Pending
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsSigningOpen(true)}
            className="text-xs font-semibold border-slate-300 hover:bg-slate-50"
          >
            <PenTool className="h-3.5 w-3.5 mr-1.5 text-blue-600" />
            {signature ? 'Re-sign / Update Signature' : 'Sign Challan Now'}
          </Button>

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
            className="bg-slate-900 text-white hover:bg-black text-xs font-bold shadow-xs px-4"
          >
            <Printer className="h-4 w-4 mr-1.5" /> Print Delivery Challan
          </Button>
        </div>
      </div>

      {/* Printable Sheet Viewport */}
      <div className="py-6 print:py-0">
        {layout === 'THERMAL' ? (
          /* 80mm Thermal Slip */
          <div ref={thermalContainerRef} className="thermal-receipt-container w-[76mm] max-w-[76mm] mx-auto p-3 bg-white text-black font-mono text-[10px] leading-tight border border-slate-300 rounded shadow-sm print:border-none print:shadow-none">
            <div className="text-center pb-2 border-b border-dashed border-black">
              <h3 className="font-extrabold text-sm uppercase tracking-tight">{company.companyName}</h3>
              <p className="text-[10px]">{company.address}, {company.city}</p>
              <p className="text-[10px] font-bold">GSTIN: {company.gstin} | PH: {company.phone}</p>
              <div className="inline-block mt-1 px-2 py-0.5 border border-black font-bold uppercase text-[10px]">
                RULE 55 DELIVERY CHALLAN ({challan.type})
              </div>
            </div>

            <div className="py-2 border-b border-dashed border-black text-[10px] space-y-0.5">
              <div className="flex justify-between">
                <span>DC NO: <strong>{challan.dcNumber}</strong></span>
                <span>{formatDate(challan.challanDate)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>VEHICLE: <strong>{challan.vehicleNo || 'Self Transport'}</strong></span>
                <span>DRV: {challan.driverName || 'N/A'}</span>
              </div>
              <div className="pt-1 mt-1 border-t border-dotted border-slate-300">
                <p className="font-bold uppercase text-[11px] truncate">{challan.party?.name}</p>
                <p className="text-[10px] truncate text-slate-700">
                  Site: {challan.toSite?.siteName || challan.fromSite?.siteName || 'Main Yard'}
                </p>
                <p className="text-[10px]">GSTIN: {challan.party?.gstin || 'Unregistered'}</p>
              </div>
            </div>

            <div className="py-2 border-b border-dashed border-black space-y-1 text-[10px]">
              <div className="flex justify-between font-bold border-b border-black pb-0.5 text-[9px] uppercase">
                <span>Equipment Item</span>
                <span>{challan.type === 'INWARD' ? 'Good / Dmg / Lost' : 'Dispatch Qty'}</span>
              </div>
              {challan.lines.map((l: any, i: number) => (
                <div key={i} className="flex justify-between items-start text-[10px]">
                  <span className="font-semibold text-slate-900 leading-tight pr-1 truncate max-w-[150px]">
                    {i + 1}. {l.item?.name}
                  </span>
                  <span className="font-bold text-black font-mono whitespace-nowrap">
                    {challan.type === 'INWARD'
                      ? `${l.qtyGood}G / ${l.qtyDamaged}D / ${l.qtyLost}L`
                      : `${l.qtyGood} ${l.item?.unit || 'Nos'}`}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 pb-1 text-center text-[9px] space-y-2">
              <p className="text-[8px] text-slate-500">Security Gate Cleared & Equipment Verified</p>
              <div className="flex justify-between items-end pt-2 text-[9px]">
                <div className="text-left max-w-[120px]">
                  {signature ? (
                    <div className="mb-1">
                      <img
                        src={signature}
                        alt="Driver Signature"
                        className="h-8 max-w-[100px] object-contain border border-black bg-white mb-0.5"
                      />
                      <span className="block text-[8px] font-bold truncate">
                        {signerName}
                      </span>
                    </div>
                  ) : (
                    <div className="h-8 w-20 border-b border-black mb-1" />
                  )}
                  <span className="font-bold">Driver Signature</span>
                </div>
                <div className="text-right max-w-[120px]">
                  <div className="h-8 w-20 border-b border-black mb-1 ml-auto" />
                  <span className="font-bold">Yard Supervisor</span>
                </div>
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
                  DELIVERY CHALLAN & GATE PASS ({challan.type}) - RULE 55 GST
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-xs">
                <div>
                  <p><span className="font-semibold text-slate-600">DC Number:</span> <strong className="font-mono text-slate-900">{challan.dcNumber}</strong></p>
                  <p><span className="font-semibold text-slate-600">Date:</span> <span className="font-mono">{formatDate(challan.challanDate)}</span></p>
                  <p><span className="font-semibold text-slate-600">Vehicle No:</span> <strong className="font-mono uppercase">{challan.vehicleNo || 'Self'}</strong></p>
                  <p><span className="font-semibold text-slate-600">Driver Name / Phone:</span> {challan.driverName || 'N/A'} {challan.driverPhone ? `(${challan.driverPhone})` : ''}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 uppercase text-sm">{challan.party?.name}</p>
                  <p className="text-slate-600">{challan.party?.address}</p>
                  <p><span className="font-semibold text-slate-600">Site Location:</span> <strong className="text-slate-800">{challan.toSite?.siteName || challan.fromSite?.siteName || 'Main Yard'}</strong></p>
                  <p><span className="font-semibold text-slate-600">GSTIN:</span> <span className="font-mono">{challan.party?.gstin || 'Unregistered'}</span></p>
                </div>
              </div>

              <table className="w-full text-left my-4 border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-300 bg-slate-100 font-bold text-slate-800">
                    <th className="py-2 px-2.5">#</th>
                    <th className="py-2 px-2.5">Equipment Description</th>
                    <th className="py-2 px-2 text-center">Unit</th>
                    {challan.type === 'INWARD' ? (
                      <>
                        <th className="py-2 px-2.5 text-right text-emerald-800">Good Qty</th>
                        <th className="py-2 px-2.5 text-right text-amber-800">Damaged</th>
                        <th className="py-2 px-2.5 text-right text-rose-800">Lost/Scrap</th>
                        <th className="py-2 px-2.5 text-right font-black">Total Inward</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2 px-2.5 text-right">Dispatched Qty</th>
                        <th className="py-2 px-2.5 text-right">Weight (Kg)</th>
                        <th className="py-2 px-2.5 text-right">Remarks</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {challan.lines.map((l: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="py-2 px-2.5">{i + 1}</td>
                      <td className="py-2 px-2.5 font-sans font-semibold text-slate-900">{l.item?.name}</td>
                      <td className="py-2 px-2 text-center font-sans text-slate-600">{l.item?.unit || 'NOS'}</td>
                      {challan.type === 'INWARD' ? (
                        <>
                          <td className="py-2 px-2.5 text-right font-bold text-emerald-700">{l.qtyGood}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-amber-700">{l.qtyDamaged}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-rose-700">{l.qtyLost}</td>
                          <td className="py-2 px-2.5 text-right font-black text-slate-900">{l.qtyGood + l.qtyDamaged + l.qtyLost}</td>
                        </>
                      ) : (
                        <>
                          <td className="py-2 px-2.5 text-right font-black text-slate-900">{l.qtyGood}</td>
                          <td className="py-2 px-2.5 text-right text-slate-600">{(l.qtyGood * (l.item?.weightKg || 0)).toFixed(1)}</td>
                          <td className="py-2 px-2.5 text-right font-sans text-[11px] text-slate-500">{l.notes || 'Sound Condition'}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Signatory Section */}
            <div className="pt-8 mt-8 print:mt-auto">
              <div className="flex justify-between items-end text-xs text-slate-600 border-t border-slate-200 pt-6">
                {/* Driver / Carrier Signature */}
                <div className="text-center w-48">
                  {signature ? (
                    <div className="flex flex-col items-center justify-end min-h-[58px] pb-1">
                      <img
                        src={signature}
                        alt="Driver Signature"
                        className="h-12 max-h-12 max-w-[160px] object-contain mb-0.5"
                      />
                      <span className="text-[10px] font-mono text-emerald-800 font-semibold truncate max-w-full">
                        ✓ {signerName}
                      </span>
                      {signedAtDate && (
                        <span className="text-[9px] text-slate-500 font-mono">
                          {formatDate(signedAtDate)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="h-14 flex items-end justify-center text-[10px] text-slate-400 italic pb-1">
                      Driver / Transporter Signature
                    </div>
                  )}
                  <div className="w-full border-b border-slate-400 mb-1" />
                  <span className="font-sans font-semibold text-slate-800">Driver / Carrier Signature</span>
                </div>

                {/* Site Receiver / Contractor Signature */}
                <div className="text-center w-48">
                  <div className="h-14 flex items-end justify-center text-[10px] text-slate-400 italic pb-1">
                    Acknowledgment of Materials
                  </div>
                  <div className="w-full border-b border-slate-400 mb-1" />
                  <span className="font-sans font-semibold text-slate-800">Contractor / Site Receiver</span>
                </div>

                {/* Consignor Yard Officer Signature */}
                <div className="text-center w-52">
                  <div className="h-14 flex flex-col justify-end items-center pb-1">
                    <span className="text-[10px] font-bold text-slate-700">{company.companyName || 'ERP Demo Model'} Yard</span>
                    <span className="text-[9px] text-slate-400 font-mono">Rule 55 Consignor</span>
                  </div>
                  <div className="w-full border-b border-slate-400 mb-1" />
                  <span className="font-sans font-semibold text-slate-800">For {company.companyName || 'ERP Demo Model'}</span>
                </div>
              </div>

              <div className="mt-4 pt-2 border-t border-dotted border-slate-200 flex justify-between text-[10px] text-slate-500 font-mono">
                <span>Vehicle: {challan.vehicleNo || 'Self Carriage'}</span>
                <span>Gate Pass issued under Rule 55 CGST / SGST Rules</span>
                <span>{signature ? '✓ Digitally Verified & Signed' : 'Physical Verification Required'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick In-View Signature Capture Dialog */}
      <Dialog open={isSigningOpen} onOpenChange={setIsSigningOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PenTool className="h-5 w-5 text-blue-600" />
              Capture Driver Signature
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <p className="text-xs text-slate-600">
              Challan: <strong className="font-mono text-slate-900">{challan.dcNumber}</strong> ({challan.party?.name})
            </p>

            <SignaturePad
              title="Driver / Receiver Signature Pad"
              subtitle="Touch or draw signature to acknowledge delivery & equipment counts"
              onSignatureChange={setQuickSignature}
            />

            {signError && (
              <p className="text-xs text-rose-600 font-semibold">{signError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsSigningOpen(false)}
                disabled={isSavingSign}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                disabled={!quickSignature || isSavingSign}
                onClick={handleSaveSignature}
              >
                {isSavingSign ? 'Saving...' : 'Save Signature & Update'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
