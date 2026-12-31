'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Printer, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UpiQrCode } from '@/components/ui/upi-qr-code';
import { formatCurrency, formatDate } from '@/lib/utils';

interface PrintStatementViewProps {
  party: any;
  company: any;
  journalEntries: any[];
  fromDate?: string;
  toDate?: string;
  autoPrint?: boolean;
}

export function PrintStatementView({
  party,
  company,
  journalEntries,
  fromDate = '',
  toDate = '',
  autoPrint = false,
}: PrintStatementViewProps) {
  const router = useRouter();

  React.useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [autoPrint]);

  // Compute ledger lines with opening balance
  const { lines, openingBalance, periodDebit, periodCredit, closingBalance } = React.useMemo(() => {
    let opBal = 0;
    let pDebit = 0;
    let pCredit = 0;
    const resultLines: any[] = [];

    // Sort chronologically
    const sorted = [...journalEntries].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    for (const entry of sorted) {
      const entryDateStr = new Date(entry.date).toISOString().split('T')[0];
      for (const line of entry.lines) {
        if (line.partyId === party.id) {
          const debit = line.debit;
          const credit = line.credit;

          if (fromDate && entryDateStr < fromDate) {
            opBal += debit - credit;
          } else if (!toDate || entryDateStr <= toDate) {
            pDebit += debit;
            pCredit += credit;
            resultLines.push({
              date: entry.date,
              entryNumber: entry.entryNumber,
              narration: entry.narration,
              debit,
              credit,
            });
          }
        }
      }
    }

    let running = opBal;
    const finalLines = resultLines.map((l) => {
      running += l.debit - l.credit;
      return { ...l, balance: running };
    });

    return {
      lines: finalLines,
      openingBalance: opBal,
      periodDebit: pDebit,
      periodCredit: pCredit,
      closingBalance: running,
    };
  }, [journalEntries, party.id, fromDate, toDate]);

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white text-slate-900">
      {/* Top Floating Control Bar - Hidden During Print */}
      <div className="no-print sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-3 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/ledgers')}
            className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Ledgers
          </Button>
          <div className="h-4 w-[1px] bg-slate-200" />
          <span className="text-xs font-mono font-bold text-slate-800">
            Statement of Account · {party.name}
          </span>
        </div>

        <Button
          size="sm"
          onClick={() => window.print()}
          className="bg-slate-900 text-white hover:bg-black text-xs font-bold shadow-xs px-4"
        >
          <Printer className="h-4 w-4 mr-1.5" /> Print Statement of Account
        </Button>
      </div>

      {/* Printable Sheet Viewport */}
      <div className="py-6 print:py-0">
        <div className="a4-print-document mx-auto p-10 bg-white text-slate-900 shadow-xl border border-slate-200 text-xs flex flex-col justify-between my-2 print:border-none print:shadow-none print:my-0">
          <div className="space-y-4">
            <div className="text-center pb-3 border-b-2 border-slate-800">
              <h3 className="font-extrabold text-xl uppercase tracking-tight text-slate-900">{company.companyName}</h3>
              <p className="text-xs text-slate-600">{company.address}, {company.city} - {company.stateCode}</p>
              <p className="text-xs font-mono font-semibold text-slate-700">
                GSTIN: {company.gstin} | PAN: {company.pan} | PH: {company.phone}
              </p>
              <div className="inline-block mt-2 px-5 py-1 bg-slate-100 border border-slate-400 rounded font-black uppercase tracking-wider text-xs text-slate-900">
                STATEMENT OF ACCOUNT / CONTRACTOR LEDGER
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-xs">
              <div>
                <p><span className="font-semibold text-slate-600">Statement Date:</span> <span className="font-mono">{formatDate(new Date())}</span></p>
                <p>
                  <span className="font-semibold text-slate-600">Period:</span>{' '}
                  <span className="font-mono">
                    {fromDate ? formatDate(fromDate) : 'Inception'} to {toDate ? formatDate(toDate) : 'Today'}
                  </span>
                </p>
                <p><span className="font-semibold text-slate-600">Caution Deposit Held:</span> <strong className="font-mono text-emerald-700">{formatCurrency(party.cautionDepositBalance)}</strong></p>
              </div>
              <div>
                <p className="font-bold text-slate-900 uppercase text-sm">{party.name}</p>
                <p className="text-slate-600">{party.address || 'Address on file'}</p>
                <p><span className="font-semibold text-slate-600">Phone:</span> {party.phone || '-'}</p>
                {party.gstin && <p><span className="font-semibold text-slate-600">GSTIN:</span> <span className="font-mono">{party.gstin}</span></p>}
              </div>
            </div>

            <table className="w-full text-left my-4 border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-slate-300 bg-slate-100 font-bold text-slate-800">
                  <th className="py-2 px-2.5">Date</th>
                  <th className="py-2 px-2.5">Ref #</th>
                  <th className="py-2 px-2.5">Particulars / Narration</th>
                  <th className="py-2 px-2.5 text-right">Debit / Billed (₹)</th>
                  <th className="py-2 px-2.5 text-right">Credit / Paid (₹)</th>
                  <th className="py-2 px-2.5 text-right">Balance Due (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {fromDate && (
                  <tr className="bg-slate-50/80 font-bold">
                    <td className="py-2 px-2.5">{formatDate(fromDate)}</td>
                    <td className="py-2 px-2.5">OB</td>
                    <td className="py-2 px-2.5 font-sans">Opening Balance (b/f)</td>
                    <td className="py-2 px-2.5 text-right">{openingBalance > 0 ? formatCurrency(openingBalance) : '-'}</td>
                    <td className="py-2 px-2.5 text-right">{openingBalance < 0 ? formatCurrency(-openingBalance) : '-'}</td>
                    <td className="py-2 px-2.5 text-right text-slate-900">{formatCurrency(openingBalance)}</td>
                  </tr>
                )}
                {lines.map((l: any, i: number) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="py-2 px-2.5 text-slate-600">{formatDate(l.date)}</td>
                    <td className="py-2 px-2.5 font-bold text-slate-800">{l.entryNumber}</td>
                    <td className="py-2 px-2.5 font-sans text-slate-900">{l.narration}</td>
                    <td className="py-2 px-2.5 text-right text-slate-900">{l.debit > 0 ? formatCurrency(l.debit) : '-'}</td>
                    <td className="py-2 px-2.5 text-right text-emerald-700">{l.credit > 0 ? formatCurrency(l.credit) : '-'}</td>
                    <td className="py-2 px-2.5 text-right font-bold text-slate-900">{formatCurrency(l.balance)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-800 bg-slate-100 font-mono font-bold text-xs">
                <tr>
                  <td colSpan={3} className="py-2.5 px-2.5 font-sans uppercase">Total Period Activity:</td>
                  <td className="py-2.5 px-2.5 text-right text-slate-900">{formatCurrency(periodDebit)}</td>
                  <td className="py-2.5 px-2.5 text-right text-emerald-700">{formatCurrency(periodCredit)}</td>
                  <td className="py-2.5 px-2.5 text-right text-slate-900">{formatCurrency(closingBalance)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="space-y-4 pt-6">
            <div className="grid grid-cols-2 gap-4 pt-3 border-t-2 border-slate-300 font-mono text-xs">
              <div className="flex items-start gap-4">
                {company.upiId && closingBalance > 0 && (
                  <div className="shrink-0 bg-white p-1.5 border border-slate-300 rounded shadow-xs text-center">
                    <UpiQrCode
                      upiId={company.upiId}
                      payeeName={company.companyName}
                      amount={closingBalance}
                      transactionNote={`SOA ${party.name.slice(0, 15)}`}
                      size={80}
                      showLabel={false}
                    />
                    <p className="text-[8px] font-sans font-bold text-slate-800 mt-1 uppercase tracking-tight">Scan & Clear Dues</p>
                  </div>
                )}
                <div>
                  <h5 className="font-sans font-bold text-slate-800 uppercase mb-1">Bank Remittance & Instant Settlement</h5>
                  <p className="text-slate-600">Bank: {company.bankName}</p>
                  <p className="text-slate-600">A/C: {company.accountNo}</p>
                  <p className="text-slate-600">IFSC: {company.ifsc}</p>
                  <p className="text-slate-600">UPI ID: <strong className="font-mono text-slate-900">{company.upiId}</strong></p>
                </div>
              </div>

              <div className="space-y-1 text-right">
                <p><span className="text-slate-600 font-sans">Total Billed in Period: </span>{formatCurrency(periodDebit)}</p>
                <p><span className="text-slate-600 font-sans">Total Received in Period: </span>{formatCurrency(periodCredit)}</p>
                <p className="text-base font-bold text-slate-900 border-t border-slate-300 pt-1">
                  <span className="font-sans">Net Balance Outstanding: </span>
                  <span className={closingBalance > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                    {formatCurrency(closingBalance)}
                  </span>
                </p>
              </div>
            </div>

            <div className="pt-10 flex justify-between items-end text-xs text-slate-600 border-t border-slate-200 mt-6">
              <div className="text-center">
                <div className="w-36 border-b border-slate-400 mb-1" />
                <span className="font-sans font-semibold">Contractor Signature</span>
              </div>
              <div className="text-center">
                <div className="w-40 border-b border-slate-400 mb-1" />
                <span className="font-sans font-semibold">For {company.companyName}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
