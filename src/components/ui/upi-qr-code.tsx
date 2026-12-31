'use client';

import * as React from 'react';
import QRCode from 'qrcode';
import { Smartphone, Check, Copy } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface UpiQrCodeProps {
  upiId: string;
  payeeName: string;
  amount: number | string;
  transactionNote?: string;
  size?: number;
  showLabel?: boolean;
  className?: string;
}

export function UpiQrCode({
  upiId,
  payeeName,
  amount,
  transactionNote = 'Rental Hire Payment',
  size = 110,
  showLabel = true,
  className = '',
}: UpiQrCodeProps) {
  const [svgXml, setSvgXml] = React.useState<string>('');
  const [copied, setCopied] = React.useState(false);

  const numAmount = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  const formattedAmt = numAmount.toFixed(2);

  // NPCI Official UPI URI Specification
  const upiUri = React.useMemo(() => {
    const cleanUpiId = (upiId || '').trim();
    if (!cleanUpiId) return '';
    const cleanPayee = (payeeName || 'ERP Demo Model').trim();
    const cleanNote = (transactionNote || 'Rental Hire Settlement').trim().slice(0, 40);

    return `upi://pay?pa=${encodeURIComponent(cleanUpiId)}&pn=${encodeURIComponent(cleanPayee)}&am=${formattedAmt}&cu=INR&tn=${encodeURIComponent(cleanNote)}`;
  }, [upiId, payeeName, formattedAmt, transactionNote]);

  React.useEffect(() => {
    if (!upiUri) {
      setSvgXml('');
      return;
    }

    QRCode.toString(
      upiUri,
      {
        type: 'svg',
        margin: 1,
        width: size,
        color: {
          dark: '#0f172a', // high-contrast slate-900
          light: '#ffffff',
        },
      },
      (err, string) => {
        if (!err && string) {
          setSvgXml(string);
        } else {
          console.error('Failed to generate UPI QR code SVG', err);
        }
      }
    );
  }, [upiUri, size]);

  const handleCopy = () => {
    if (!upiId) return;
    try {
      navigator.clipboard?.writeText?.(upiId);
    } catch (e) {
      // ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!upiId) {
    return (
      <div className={`flex flex-col items-center justify-center p-2 text-center text-slate-400 text-[10px] border border-dashed border-slate-200 rounded ${className}`}>
        <span>UPI ID not configured</span>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      {/* SVG Container */}
      {svgXml ? (
        <div
          className="bg-white p-1 rounded-md border border-slate-200 shadow-2xs inline-block"
          style={{ width: size + 8, height: size + 8 }}
          dangerouslySetInnerHTML={{ __html: svgXml }}
          title={`UPI Scan & Pay: ${upiId} (₹${formattedAmt})`}
        />
      ) : (
        <div
          className="bg-slate-50 border border-slate-200 rounded-md flex items-center justify-center text-[10px] text-slate-400"
          style={{ width: size, height: size }}
        >
          Generating QR...
        </div>
      )}

      {showLabel && (
        <div className="mt-1.5 space-y-0.5 text-center">
          <div className="flex items-center justify-center gap-1 text-[9px] font-bold text-slate-800 uppercase tracking-tight">
            <Smartphone className="h-3 w-3 text-emerald-600" />
            <span>Scan & Pay via UPI</span>
          </div>

          <p className="text-[8px] text-slate-500 font-mono leading-none">
            GPay • PhonePe • Paytm • BHIM
          </p>

          <button
            type="button"
            onClick={handleCopy}
            className="no-print inline-flex items-center gap-1 text-[9px] font-mono text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded transition-colors"
            title="Click to copy UPI ID"
          >
            <span>{upiId}</span>
            {copied ? <Check className="h-2.5 w-2.5 text-emerald-600" /> : <Copy className="h-2.5 w-2.5" />}
          </button>
        </div>
      )}
    </div>
  );
}
