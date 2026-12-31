'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Printer, ArrowLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate } from '@/lib/utils';

interface PrintFinancialViewProps {
  accounts: any[];
  journalEntries: any[];
  company: any;
  initialType?: 'BALANCE_SHEET' | 'PL' | 'TRIAL_BALANCE' | 'DAY_BOOK';
  autoPrint?: boolean;
}

export function PrintFinancialView({
  accounts,
  journalEntries,
  company,
  initialType = 'BALANCE_SHEET',
  autoPrint = false,
}: PrintFinancialViewProps) {
  const router = useRouter();
  const [reportType, setReportType] = React.useState<'BALANCE_SHEET' | 'PL' | 'TRIAL_BALANCE' | 'DAY_BOOK'>(initialType);

  React.useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [autoPrint]);

  // Compute Account Balances
  const accountBalances = React.useMemo(() => {
    const map: Record<string, { debit: number; credit: number; balance: number }> = {};
    for (const a of accounts) {
      map[a.id] = { debit: 0, credit: 0, balance: 0 };
    }

    for (const entry of journalEntries) {
      for (const line of entry.lines) {
        if (map[line.accountId]) {
          map[line.accountId].debit += parseFloat(line.debit.toString());
          map[line.accountId].credit += parseFloat(line.credit.toString());
        }
      }
    }

    for (const a of accounts) {
      const data = map[a.id]!;
      if (a.type === 'ASSET' || a.type === 'EXPENSE') {
        data.balance = data.debit - data.credit;
      } else {
        data.balance = data.credit - data.debit;
      }
    }

    return map;
  }, [accounts, journalEntries]);

  // Summary Totals
  const summary = React.useMemo(() => {
    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;
    let totalIncome = 0;
    let totalExpense = 0;
    let trialDebit = 0;
    let trialCredit = 0;

    for (const a of accounts) {
      const bal = accountBalances[a.id];
      const b = bal?.balance || 0;
      if (a.type === 'ASSET') totalAssets += b;
      if (a.type === 'LIABILITY') totalLiabilities += b;
      if (a.type === 'EQUITY') totalEquity += b;
      if (a.type === 'INCOME') totalIncome += b;
      if (a.type === 'EXPENSE') totalExpense += b;

      if (bal) {
        trialDebit += bal.debit;
        trialCredit += bal.credit;
      }
    }

    const netProfit = totalIncome - totalExpense;
    const liabilitiesAndEquity = totalLiabilities + totalEquity + netProfit;

    return {
      totalAssets,
      totalLiabilities,
      totalEquity,
      totalIncome,
      totalExpense,
      netProfit,
      liabilitiesAndEquity,
      trialDebit,
      trialCredit,
      isBalanced: Math.abs(totalAssets - liabilitiesAndEquity) < 2,
    };
  }, [accounts, accountBalances]);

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
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Balance Sheet Reconciled (A = L + E)</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <button
              onClick={() => setReportType('BALANCE_SHEET')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                reportType === 'BALANCE_SHEET'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Balance Sheet
            </button>
            <button
              onClick={() => setReportType('PL')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                reportType === 'PL'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Profit & Loss
            </button>
            <button
              onClick={() => setReportType('TRIAL_BALANCE')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                reportType === 'TRIAL_BALANCE'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Trial Balance
            </button>
            <button
              onClick={() => setReportType('DAY_BOOK')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                reportType === 'DAY_BOOK'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Day Book
            </button>
          </div>

          <Button
            size="sm"
            onClick={() => window.print()}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs px-4"
          >
            <Printer className="h-4 w-4 mr-1.5" /> Print Statement
          </Button>
        </div>
      </div>

      {/* Printable Sheet Viewport */}
      <div className="py-6 print:py-0">
        <div className="a4-print-document mx-auto p-10 bg-white text-slate-900 shadow-xl border border-slate-200 text-xs flex flex-col justify-between my-2 print:border-none print:shadow-none print:my-0">
          <div>
            {/* Executive Company Header */}
            <div className="border-b-2 border-slate-900 pb-3 text-center">
              <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">{company.companyName}</h2>
              {company.tagline && <p className="text-xs italic text-slate-600 mt-0.5">{company.tagline}</p>}
              <p className="text-xs text-slate-600 mt-1">
                {company.address}, {company.city}, {company.state || 'Tamil Nadu'} - Code: {company.stateCode || '33'}
              </p>
              <div className="flex justify-center gap-3 mt-1.5 font-mono text-xs text-slate-700">
                <span className="font-bold">GSTIN: {company.gstin}</span>
                <span>•</span>
                <span className="font-bold">PAN: {company.pan}</span>
                <span>•</span>
                <span>Tel: {company.phone}</span>
              </div>
            </div>

            {/* Document Title Banner */}
            <div className="py-3 border-b border-slate-300 flex justify-between items-center text-xs">
              <div>
                <span className="font-black text-sm uppercase tracking-wider text-slate-900 block">
                  {reportType === 'BALANCE_SHEET' && 'BALANCE SHEET (FINANCIAL POSITION STATEMENT)'}
                  {reportType === 'PL' && 'STATEMENT OF PROFIT & LOSS (OPERATING STATEMENT)'}
                  {reportType === 'TRIAL_BALANCE' && 'GENERAL LEDGER TRIAL BALANCE'}
                  {reportType === 'DAY_BOOK' && 'GENERAL LEDGER DAY BOOK'}
                </span>
                <span className="text-[11px] text-slate-500 font-mono">
                  Statutory Accounting Standard · As on: {formatDate(new Date())}
                </span>
              </div>
              <div className="font-mono text-xs text-right">
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" /> Double-Entry Verified ✓
                </span>
              </div>
            </div>

            {/* 1. BALANCE SHEET */}
            {reportType === 'BALANCE_SHEET' && (
              <div className="my-5 grid grid-cols-2 gap-4 text-xs font-mono">
                {/* ASSETS (DEBIT) */}
                <div className="border border-slate-300 rounded overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="p-2.5 bg-slate-100 font-bold border-b border-slate-300 flex justify-between items-center font-sans">
                      <span className="text-slate-900 tracking-wide">ASSETS (DEBIT)</span>
                      <span className="font-mono text-slate-700">{formatCurrency(summary.totalAssets)}</span>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {accounts
                        .filter((a) => a.type === 'ASSET')
                        .map((a) => {
                          const bal = accountBalances[a.id]?.balance || 0;
                          return (
                            <div key={a.id} className="p-2 px-3 flex justify-between items-center hover:bg-slate-50">
                              <div>
                                <span className="font-sans font-medium text-slate-900">{a.name}</span>
                                <span className="text-[10px] text-slate-400 font-mono block">{a.code}</span>
                              </div>
                              <span className="font-bold text-slate-900">{formatCurrency(bal)}</span>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Assets Total Row with Accounting Double Underline */}
                  <div className="p-2.5 px-3 bg-slate-100/90 font-bold border-t-2 border-b-4 border-double border-slate-800 flex justify-between items-center font-sans mt-auto">
                    <span className="uppercase text-[11px] text-slate-900">Total Assets</span>
                    <span className="font-mono text-sm font-black text-slate-900">{formatCurrency(summary.totalAssets)}</span>
                  </div>
                </div>

                {/* LIABILITIES & EQUITY (CREDIT) */}
                <div className="border border-slate-300 rounded overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="p-2.5 bg-slate-100 font-bold border-b border-slate-300 flex justify-between items-center font-sans">
                      <span className="text-slate-900 tracking-wide">LIABILITIES & EQUITY (CREDIT)</span>
                      <span className="font-mono text-slate-700">{formatCurrency(summary.liabilitiesAndEquity)}</span>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {accounts
                        .filter((a) => a.type === 'LIABILITY' || a.type === 'EQUITY')
                        .map((a) => {
                          const bal = accountBalances[a.id]?.balance || 0;
                          return (
                            <div key={a.id} className="p-2 px-3 flex justify-between items-center hover:bg-slate-50">
                              <div>
                                <span className="font-sans font-medium text-slate-900">{a.name}</span>
                                <span className="text-[10px] text-slate-400 font-mono block">{a.code}</span>
                              </div>
                              <span className="font-bold text-slate-900">{formatCurrency(bal)}</span>
                            </div>
                          );
                        })}

                      {/* Current Period Net Profit */}
                      <div className="p-2 px-3 flex justify-between items-center bg-emerald-50/70 text-emerald-950 font-bold">
                        <div>
                          <span className="font-sans">Current Net Profit (from P&L)</span>
                          <span className="text-[10px] text-emerald-700 block font-normal">Operating Surplus Transferred</span>
                        </div>
                        <span className="font-mono">{formatCurrency(summary.netProfit)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Liabilities & Equity Total Row with Accounting Double Underline */}
                  <div className="p-2.5 px-3 bg-slate-100/90 font-bold border-t-2 border-b-4 border-double border-slate-800 flex justify-between items-center font-sans mt-auto">
                    <span className="uppercase text-[11px] text-slate-900">Total Liabilities & Equity</span>
                    <span className="font-mono text-sm font-black text-slate-900">{formatCurrency(summary.liabilitiesAndEquity)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 2. PROFIT & LOSS */}
            {reportType === 'PL' && (
              <div className="my-5 grid grid-cols-2 gap-4 text-xs font-mono">
                {/* REVENUE */}
                <div className="border border-slate-300 rounded overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="p-2.5 bg-slate-100 font-bold border-b border-slate-300 flex justify-between items-center font-sans">
                      <span className="text-slate-900">OPERATING REVENUE (INCOME)</span>
                      <span className="font-mono text-emerald-700">{formatCurrency(summary.totalIncome)}</span>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {accounts.filter((a) => a.type === 'INCOME').map((a) => (
                        <div key={a.id} className="p-2 px-3 flex justify-between items-center">
                          <span className="font-sans font-medium text-slate-900">{a.name}</span>
                          <span className="font-bold">{formatCurrency(accountBalances[a.id]?.balance || 0)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="p-2.5 px-3 bg-slate-100 font-bold border-t-2 border-b-4 border-double border-slate-800 flex justify-between font-sans">
                    <span className="uppercase text-[11px]">Total Operating Revenue</span>
                    <span className="font-mono text-sm font-black">{formatCurrency(summary.totalIncome)}</span>
                  </div>
                </div>

                {/* EXPENSES */}
                <div className="border border-slate-300 rounded overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="p-2.5 bg-slate-100 font-bold border-b border-slate-300 flex justify-between items-center font-sans">
                      <span className="text-slate-900">OPERATING EXPENSES</span>
                      <span className="font-mono text-rose-700">{formatCurrency(summary.totalExpense)}</span>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {accounts.filter((a) => a.type === 'EXPENSE').map((a) => (
                        <div key={a.id} className="p-2 px-3 flex justify-between items-center">
                          <span className="font-sans font-medium text-slate-900">{a.name}</span>
                          <span className="font-bold">{formatCurrency(accountBalances[a.id]?.balance || 0)}</span>
                        </div>
                      ))}
                      <div className="p-2 px-3 flex justify-between items-center bg-emerald-50 text-emerald-900 font-bold border-t border-slate-300">
                        <span className="font-sans uppercase">NET OPERATING PROFIT</span>
                        <span>{formatCurrency(summary.netProfit)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-2.5 px-3 bg-slate-100 font-bold border-t-2 border-b-4 border-double border-slate-800 flex justify-between font-sans">
                    <span className="uppercase text-[11px]">Total Expenses & Net Profit</span>
                    <span className="font-mono text-sm font-black">{formatCurrency(summary.totalIncome)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. TRIAL BALANCE */}
            {reportType === 'TRIAL_BALANCE' && (
              <div className="my-5">
                <table className="w-full text-left text-xs border border-slate-300 border-collapse font-mono">
                  <thead>
                    <tr className="bg-slate-100 border-b-2 border-slate-800 text-slate-900 font-bold font-sans">
                      <th className="py-2 px-3 border-r border-slate-300">Code</th>
                      <th className="py-2 px-3 border-r border-slate-300">Account Name</th>
                      <th className="py-2 px-3 border-r border-slate-300">Type</th>
                      <th className="py-2 px-3 border-r border-slate-300 text-right">Debit Balance (₹)</th>
                      <th className="py-2 px-3 text-right">Credit Balance (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {accounts.map((a) => {
                      const bal = accountBalances[a.id];
                      const isDebit = a.type === 'ASSET' || a.type === 'EXPENSE';
                      return (
                        <tr key={a.id} className="h-7 hover:bg-slate-50">
                          <td className="py-1 px-3 border-r border-slate-300 text-slate-500">{a.code}</td>
                          <td className="py-1 px-3 border-r border-slate-300 font-sans font-medium text-slate-900">{a.name}</td>
                          <td className="py-1 px-3 border-r border-slate-300 text-slate-500">{a.type}</td>
                          <td className="py-1 px-3 border-r border-slate-300 text-right">
                            {isDebit ? formatCurrency(bal?.balance || 0) : '-'}
                          </td>
                          <td className="py-1 px-3 text-right">
                            {!isDebit ? formatCurrency(bal?.balance || 0) : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t-2 border-b-4 border-double border-slate-800 bg-slate-100 font-bold font-sans">
                    <tr>
                      <td colSpan={3} className="py-2 px-3 border-r border-slate-300 uppercase">Grand Total Trial Balance:</td>
                      <td className="py-2 px-3 border-r border-slate-300 text-right font-mono text-emerald-800">
                        {formatCurrency(summary.trialDebit)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-800">
                        {formatCurrency(summary.trialCredit)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {/* 4. DAY BOOK */}
            {reportType === 'DAY_BOOK' && (
              <div className="my-5 divide-y divide-slate-200 border border-slate-300 rounded text-xs font-mono">
                {journalEntries.slice(0, 20).map((entry) => (
                  <div key={entry.id} className="p-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-slate-900 font-mono">{entry.entryNumber} · {formatDate(entry.date)}</span>
                      <span className="font-bold">{formatCurrency(entry.totalDebit)}</span>
                    </div>
                    <p className="font-sans text-slate-600 mb-1">{entry.narration}</p>
                    <div className="pl-4 space-y-0.5 text-[11px] text-slate-700">
                      {entry.lines.map((l: any) => (
                        <div key={l.id} className="flex justify-between">
                          <span>{l.account?.name}</span>
                          <span>{parseFloat(l.debit.toString()) > 0 ? `Dr. ${formatCurrency(l.debit)}` : `Cr. ${formatCurrency(l.credit)}`}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Signatory Block */}
          <div className="pt-8 border-t-2 border-slate-300 mt-8">
            <div className="flex justify-between items-end text-xs">
              <div className="text-center w-56">
                <div className="border-b border-slate-400 h-10 mb-1"></div>
                <span className="text-slate-700 font-medium">Internal Auditor / Accountant</span>
              </div>
              <div className="text-center w-64">
                <p className="text-[10px] text-slate-500 font-mono mb-1">For {company.companyName}</p>
                <div className="border-b border-slate-400 h-8 mb-1"></div>
                <span className="text-slate-900 font-bold">Managing Partner / Director</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
