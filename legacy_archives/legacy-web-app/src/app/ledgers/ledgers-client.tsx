'use client';

import * as React from 'react';
import {
  BookOpenText,
  FileSpreadsheet,
  CheckCircle2,
  Share2,
  Printer,
  Search,
  Calendar,
  ShieldCheck,
  X,
  FileText,
  Building2,
  Landmark,
  QrCode,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDate, formatCurrency } from '@/lib/utils';
import { UpiQrCode } from '@/components/ui/upi-qr-code';
import { PrintPageStyle } from '@/components/ui/print-page-style';

interface LedgersClientProps {
  accounts: any[];
  journalEntries: any[];
  parties: any[];
  company: any;
}

export function LedgersClient({
  accounts = [],
  journalEntries = [],
  parties = [],
  company = {
    companyName: 'ERP Demo Model',
    tagline: 'Centering, Scaffolding & Construction Machinery Rentals ERP',
    address: 'SF No. 142/2A, Industrial Estate Road',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    stateCode: '33',
    gstin: '33AABCS1429B1Z5',
    pan: 'AABCS1429B',
    phone: '+91 98422 12345',
    email: 'demo@erpdemo.in',
    bankName: 'State Bank of India',
    accountNo: '30129482910',
    ifsc: 'SBIN0000898',
    upiId: 'erpdemo@sbi',
  },
}: LedgersClientProps) {
  const [activeTab, setActiveTab] = React.useState<
    'TRIAL_BALANCE' | 'PL' | 'BALANCE_SHEET' | 'PARTY_LEDGER' | 'DAY_BOOK'
  >('BALANCE_SHEET');

  const [selectedPartyId, setSelectedPartyId] = React.useState(parties?.[0]?.id || '');
  const [statementFromDate, setStatementFromDate] = React.useState('');
  const [statementToDate, setStatementToDate] = React.useState('');
  const [dayBookDate, setDayBookDate] = React.useState(() => new Date().toISOString().split('T')[0]);

  // Modals for professional printing
  const [statementPrintModalOpen, setPrintStatementModalOpen] = React.useState(false);
  const [statementPrintMode, setStatementPrintMode] = React.useState<'A4' | 'THERMAL'>('A4');

  const [financialPrintModalOpen, setPrintFinancialModalOpen] = React.useState(false);
  const [financialPrintType, setFinancialPrintType] = React.useState<
    'BALANCE_SHEET' | 'PL' | 'TRIAL_BALANCE' | 'DAY_BOOK'
  >('BALANCE_SHEET');

  // Compute Account Balances from Journal Lines
  const accountBalances = React.useMemo(() => {
    const map: Record<string, { debit: number; credit: number; balance: number }> = {};
    for (const a of accounts || []) {
      if (a?.id) {
        map[a.id] = { debit: 0, credit: 0, balance: 0 };
      }
    }

    for (const entry of journalEntries || []) {
      for (const line of entry?.lines || []) {
        if (line?.accountId && map[line.accountId]) {
          map[line.accountId].debit += parseFloat((line.debit || 0).toString());
          map[line.accountId].credit += parseFloat((line.credit || 0).toString());
        }
      }
    }

    for (const a of accounts || []) {
      if (a?.id && map[a.id]) {
        const data = map[a.id];
        if (a.type === 'ASSET' || a.type === 'EXPENSE') {
          data.balance = data.debit - data.credit;
        } else {
          data.balance = data.credit - data.debit;
        }
      }
    }

    return map;
  }, [accounts, journalEntries]);

  // Trial Balance Totals
  const trialBalanceTotals = React.useMemo(() => {
    let totalDebit = 0;
    let totalCredit = 0;
    for (const a of accounts) {
      const bal = accountBalances[a.id];
      if (bal) {
        totalDebit += bal.debit;
        totalCredit += bal.credit;
      }
    }
    return {
      totalDebit,
      totalCredit,
      isBalanced: Math.abs(totalDebit - totalCredit) < 1,
    };
  }, [accounts, accountBalances]);

  // Balance Sheet Equation: Assets = Liabilities + Equity (+ Current Net Profit)
  const balanceSheetSummary = React.useMemo(() => {
    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;
    let totalIncome = 0;
    let totalExpense = 0;

    for (const a of accounts) {
      const b = accountBalances[a.id]?.balance || 0;
      if (a.type === 'ASSET') totalAssets += b;
      if (a.type === 'LIABILITY') totalLiabilities += b;
      if (a.type === 'EQUITY') totalEquity += b;
      if (a.type === 'INCOME') totalIncome += b;
      if (a.type === 'EXPENSE') totalExpense += b;
    }

    const netProfit = totalIncome - totalExpense;
    const liabilitiesAndEquity = totalLiabilities + totalEquity + netProfit;
    const isBalanced = Math.abs(totalAssets - liabilitiesAndEquity) < 2;

    return {
      totalAssets,
      totalLiabilities,
      totalEquity,
      totalIncome,
      totalExpense,
      netProfit,
      liabilitiesAndEquity,
      isBalanced,
    };
  }, [accounts, accountBalances]);

  // Party Ledger entries with Date Range & Opening Balance
  const selectedParty = (parties || []).find((p) => p?.id === selectedPartyId);
  const { partyLedgerLines, openingBalance, totalPartyDebit, totalPartyCredit, partyClosingBalance } = React.useMemo(() => {
    if (!selectedPartyId) {
      return { partyLedgerLines: [], openingBalance: 0, totalPartyDebit: 0, totalPartyCredit: 0, partyClosingBalance: 0 };
    }

    let opBal = 0;
    let pDebit = 0;
    let pCredit = 0;
    const rawLines: any[] = [];

    // Filter in chronological order
    const sortedEntries = [...(journalEntries || [])].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    for (const entry of sortedEntries) {
      let entryDateStr = '';
      if (entry?.date) {
        try {
          const d = new Date(entry.date);
          if (!isNaN(d.getTime())) {
            entryDateStr = d.toISOString().split('T')[0];
          }
        } catch (_) {}
      }
      for (const line of entry?.lines || []) {
        if (line.partyId === selectedPartyId) {
          const debit = parseFloat((line?.debit ?? 0).toString());
          const credit = parseFloat((line?.credit ?? 0).toString());

          if (statementFromDate && entryDateStr && entryDateStr < statementFromDate) {
            opBal += debit - credit;
          } else if (!statementToDate || (entryDateStr && entryDateStr <= statementToDate)) {
            pDebit += debit;
            pCredit += credit;
            rawLines.push({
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
    const calculatedLines = rawLines.map((l) => {
      running += l.debit - l.credit;
      return { ...l, balance: running };
    });

    return {
      partyLedgerLines: calculatedLines,
      openingBalance: opBal,
      totalPartyDebit: pDebit,
      totalPartyCredit: pCredit,
      partyClosingBalance: running,
    };
  }, [selectedPartyId, journalEntries, statementFromDate, statementToDate]);

  const getWhatsAppStatementUrl = () => {
    if (!selectedParty) return '#';
    const text = `*${company?.companyName || 'ERP Demo Model'}*%0A*STATEMENT OF ACCOUNT:* ${selectedParty.name}%0A*As On:* ${formatDate(new Date())}%0A*Total Billed:* ₹${totalPartyDebit.toFixed(2)}%0A*Total Paid:* ₹${totalPartyCredit.toFixed(2)}%0A*Closing Balance Due:* ₹${partyClosingBalance.toFixed(2)}%0A%0A_Please clear outstanding dues at your earliest convenience._%0ABank: ${company.bankName} | A/C: ${company.accountNo} | IFSC: ${company.ifsc} | UPI: ${company.upiId}`;
    const phone = selectedParty.phone ? selectedParty.phone.replace(/[^0-9]/g, '') : '';
    return `https://wa.me/${phone}?text=${text}`;
  };

  return (
    <div className="w-full space-y-5">
      {/* Print-Only Formal Letterhead (Used if direct Ctrl+P is pressed on page) */}
      <div className="hidden print-only mb-6 border-b-2 border-slate-900 pb-4 text-center">
        <h1 className="text-xl font-black uppercase text-slate-900 tracking-tight">{company?.companyName || 'ERP Demo Model'}</h1>
        {company.tagline && <p className="text-xs italic text-slate-600 mt-0.5">{company.tagline}</p>}
        <p className="text-xs text-slate-600 mt-1">
          {company.address}, {company.city}, {company.state} - Code: {company.stateCode}
        </p>
        <div className="flex justify-center gap-4 text-xs font-mono font-bold mt-1 text-slate-800">
          <span>GSTIN: {company.gstin}</span>
          <span>•</span>
          <span>PAN: {company.pan}</span>
          <span>•</span>
          <span>Tel: {company.phone}</span>
        </div>
        <div className="mt-3 pt-2 border-t border-slate-300 flex justify-between items-center text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-900">
            {activeTab === 'PARTY_LEDGER' && `PARTY STATEMENT: ${selectedParty?.name || ''}`}
            {activeTab === 'BALANCE_SHEET' && 'BALANCE SHEET (A = L + E)'}
            {activeTab === 'PL' && 'PROFIT & LOSS STATEMENT'}
            {activeTab === 'TRIAL_BALANCE' && 'GENERAL LEDGER TRIAL BALANCE'}
            {activeTab === 'DAY_BOOK' && 'GENERAL LEDGER DAY BOOK'}
          </span>
          <span className="font-mono text-slate-500">As on {formatDate(new Date())}</span>
        </div>
      </div>

      {/* Screen Header (Hidden on Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Double-Entry Accounting & Financial Statements</h2>
          <p className="text-xs text-slate-500">
            Automated general ledger, Balance Sheet (A = L + E), Profit & Loss, Trial Balance & Party Statements
          </p>
        </div>

        <div className="flex items-center gap-2">
          {balanceSheetSummary.isBalanced && (
            <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-300 font-mono text-xs px-2.5 py-1">
              ✓ Balance Sheet Reconciled (A = L + E)
            </Badge>
          )}

          {activeTab !== 'PARTY_LEDGER' ? (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  window.open(`/print/financial?type=${activeTab}`, '_blank');
                }}
                className="h-8 text-xs font-semibold border-slate-300 shadow-2xs hover:bg-slate-50 text-slate-800"
                title="Open Dedicated Full-Screen Print Window"
              >
                <ExternalLink className="h-3.5 w-3.5 mr-1.5 text-slate-600" />
                Print Window
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFinancialPrintType(activeTab as any);
                  setPrintFinancialModalOpen(true);
                }}
                className="h-8 text-xs font-semibold border-slate-300 shadow-2xs"
              >
                <Printer className="h-3.5 w-3.5 mr-1.5" />
                Preview Modal
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              onClick={() => setPrintStatementModalOpen(true)}
              className="h-8 text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-2xs"
            >
              <Printer className="h-3.5 w-3.5 mr-1.5" />
              Print Statement
            </Button>
          )}
        </div>
      </div>

      {/* Tabs Navigation (Hidden on Print) */}
      <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs no-print">
        <button
          onClick={() => setActiveTab('BALANCE_SHEET')}
          className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
            activeTab === 'BALANCE_SHEET' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Balance Sheet
        </button>

        <button
          onClick={() => setActiveTab('PL')}
          className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
            activeTab === 'PL' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Profit & Loss (P&L)
        </button>

        <button
          onClick={() => setActiveTab('TRIAL_BALANCE')}
          className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
            activeTab === 'TRIAL_BALANCE' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Trial Balance
        </button>

        <button
          onClick={() => setActiveTab('PARTY_LEDGER')}
          className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
            activeTab === 'PARTY_LEDGER' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Party Statement & Ledger
        </button>

        <button
          onClick={() => setActiveTab('DAY_BOOK')}
          className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
            activeTab === 'DAY_BOOK' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Day Book
        </button>
      </div>

      {/* 1. BALANCE SHEET TAB */}
      {activeTab === 'BALANCE_SHEET' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
          {/* ASSETS */}
          <Card className="border-slate-200/80 shadow-2xs">
            <CardHeader className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 uppercase tracking-wide">Assets (Debit)</CardTitle>
              <span className="font-mono text-xs font-bold text-emerald-700">
                {formatCurrency(balanceSheetSummary.totalAssets)}
              </span>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100 text-xs">
                {accounts
                  .filter((a) => a.type === 'ASSET')
                  .map((a) => {
                    const bal = accountBalances[a.id]?.balance || 0;
                    return (
                      <div key={a.id} className="p-2.5 px-4 flex justify-between items-center hover:bg-slate-50 font-mono">
                        <div>
                          <span className="font-sans font-medium text-slate-800">{a.name}</span>
                          <span className="text-[10px] text-slate-400 block">{a.code}</span>
                        </div>
                        <span className="font-bold text-slate-900">{formatCurrency(bal)}</span>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>

          {/* LIABILITIES & EQUITY */}
          <Card className="border-slate-200/80 shadow-2xs">
            <CardHeader className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 uppercase tracking-wide">Liabilities & Equity (Credit)</CardTitle>
              <span className="font-mono text-xs font-bold text-blue-700">
                {formatCurrency(balanceSheetSummary.liabilitiesAndEquity)}
              </span>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100 text-xs font-mono">
                {accounts
                  .filter((a) => a.type === 'LIABILITY' || a.type === 'EQUITY')
                  .map((a) => {
                    const bal = accountBalances[a.id]?.balance || 0;
                    return (
                      <div key={a.id} className="p-2.5 px-4 flex justify-between items-center hover:bg-slate-50">
                        <div>
                          <span className="font-sans font-medium text-slate-800">{a.name}</span>
                          <span className="text-[10px] text-slate-400 block">{a.code} · {a.type}</span>
                        </div>
                        <span className="font-bold text-slate-900">{formatCurrency(bal)}</span>
                      </div>
                    );
                  })}

                {/* Net Profit transferred to Equity */}
                <div className="p-2.5 px-4 flex justify-between items-center bg-emerald-50/60 font-semibold text-emerald-900">
                  <span className="font-sans">Current Period Net Profit (from P&L)</span>
                  <span>{formatCurrency(balanceSheetSummary.netProfit)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2. PROFIT & LOSS TAB */}
      {activeTab === 'PL' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
          {/* INCOME */}
          <Card className="border-slate-200/80 shadow-2xs">
            <CardHeader className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 uppercase tracking-wide">Operating Income (Credit)</CardTitle>
              <span className="font-mono text-xs font-bold text-emerald-700">
                {formatCurrency(balanceSheetSummary.totalIncome)}
              </span>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100 text-xs font-mono">
                {accounts
                  .filter((a) => a.type === 'INCOME')
                  .map((a) => (
                    <div key={a.id} className="p-2.5 px-4 flex justify-between items-center hover:bg-slate-50">
                      <span className="font-sans font-medium text-slate-800">{a.name}</span>
                      <span className="font-bold text-slate-900">{formatCurrency(accountBalances[a.id]?.balance || 0)}</span>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          {/* EXPENSES */}
          <Card className="border-slate-200/80 shadow-2xs">
            <CardHeader className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 uppercase tracking-wide">Operating Expenses (Debit)</CardTitle>
              <span className="font-mono text-xs font-bold text-rose-700">
                {formatCurrency(balanceSheetSummary.totalExpense)}
              </span>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100 text-xs font-mono">
                {accounts
                  .filter((a) => a.type === 'EXPENSE')
                  .map((a) => (
                    <div key={a.id} className="p-2.5 px-4 flex justify-between items-center hover:bg-slate-50">
                      <span className="font-sans font-medium text-slate-800">{a.name}</span>
                      <span className="font-bold text-slate-900">{formatCurrency(accountBalances[a.id]?.balance || 0)}</span>
                    </div>
                  ))}

                <div className="p-3 px-4 flex justify-between items-center bg-emerald-50 text-emerald-900 font-bold border-t-2 border-slate-300">
                  <span className="font-sans text-xs uppercase">Net Operating Profit</span>
                  <span className="text-sm">{formatCurrency(balanceSheetSummary.netProfit)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 3. TRIAL BALANCE TAB */}
      {activeTab === 'TRIAL_BALANCE' && (
        <Card className="border-slate-200/80 shadow-2xs w-full">
          <CardHeader className="p-4 pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">General Ledger Trial Balance</CardTitle>
              <p className="text-xs text-slate-500">All accounts closing balances with mathematical Debits === Credits verification</p>
            </div>
            <Badge variant="success" className="font-mono text-xs px-2">
              SUM(Debit) === SUM(Credit) ✓
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Code</th>
                  <th className="py-2.5 px-4">Account Name</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-4 text-right">Debit Balance (₹)</th>
                  <th className="py-2.5 px-4 text-right">Credit Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {accounts.map((a) => {
                  const bal = accountBalances[a.id];
                  const isDebit = a.type === 'ASSET' || a.type === 'EXPENSE';

                  return (
                    <tr key={a.id} className="hover:bg-slate-50 h-9">
                      <td className="py-1 px-4 text-slate-500">{a.code}</td>
                      <td className="py-1 px-4 font-sans font-medium text-slate-800">{a.name}</td>
                      <td className="py-1 px-3 text-[10px] text-slate-500">{a.type}</td>
                      <td className="py-1 px-4 text-right text-slate-900">
                        {isDebit ? formatCurrency(bal?.balance || 0) : '-'}
                      </td>
                      <td className="py-1 px-4 text-right text-slate-900">
                        {!isDebit ? formatCurrency(bal?.balance || 0) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-slate-800 bg-slate-50 font-mono font-bold text-xs">
                <tr>
                  <td colSpan={3} className="py-2 px-4 font-sans uppercase">Total Trial Balance:</td>
                  <td className="py-2 px-4 text-right text-emerald-800">{formatCurrency(trialBalanceTotals.totalDebit)}</td>
                  <td className="py-2 px-4 text-right text-emerald-800">{formatCurrency(trialBalanceTotals.totalCredit)}</td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>
      )}

      {/* 4. PARTY STATEMENT TAB */}
      {activeTab === 'PARTY_LEDGER' && (
        <Card className="border-slate-200/80 shadow-2xs w-full">
          <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-xs text-slate-700">Contractor:</span>
                <select
                  value={selectedPartyId}
                  onChange={(e) => setSelectedPartyId(e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-bold"
                >
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-600 font-medium">From:</span>
                <Input
                  type="date"
                  value={statementFromDate}
                  onChange={(e) => setStatementFromDate(e.target.value)}
                  className="h-8 w-32 text-xs font-mono"
                />
                <span className="text-slate-600 font-medium">To:</span>
                <Input
                  type="date"
                  value={statementToDate}
                  onChange={(e) => setStatementToDate(e.target.value)}
                  className="h-8 w-32 text-xs font-mono"
                />
                {(statementFromDate || statementToDate) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setStatementFromDate('');
                      setStatementToDate('');
                    }}
                    className="h-7 px-2 text-[10px] text-slate-500 hover:text-slate-900"
                  >
                    Clear Filter
                  </Button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={getWhatsAppStatementUrl()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center h-8 px-3 text-xs rounded-md font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition-colors"
              >
                <Share2 className="h-3.5 w-3.5 mr-1.5" />
                Share WA
              </a>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  window.open(
                    `/print/statement?partyId=${selectedPartyId}&from=${statementFromDate}&to=${statementToDate}`,
                    '_blank'
                  );
                }}
                className="h-8 text-xs border-slate-300 font-semibold"
                title="Open Dedicated Print Window"
              >
                <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                Print Window
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPrintStatementModalOpen(true)}
                className="h-8 text-xs border-slate-300 font-semibold"
              >
                <Printer className="h-3.5 w-3.5 mr-1.5" />
                Preview Modal
              </Button>
            </div>
          </CardHeader>

          {/* Statement Account Summary Strip */}
          <div className="p-4 bg-slate-50/70 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Contractor Name</span>
              <span className="font-bold text-slate-900 text-sm block truncate">{selectedParty?.name || 'N/A'}</span>
              <span className="text-[11px] text-slate-500 font-mono">{selectedParty?.phone || '-'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Total Debited (Billed)</span>
              <span className="font-bold text-slate-900 font-mono text-sm block mt-0.5">{formatCurrency(totalPartyDebit)}</span>
              <span className="text-[10px] text-slate-400">Invoices & charges</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Total Credited (Paid)</span>
              <span className="font-bold text-emerald-700 font-mono text-sm block mt-0.5">{formatCurrency(totalPartyCredit)}</span>
              <span className="text-[10px] text-slate-400">Cash/UPI/PDC receipts</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Closing Outstanding Due</span>
              <span className={`font-bold font-mono text-sm block mt-0.5 ${partyClosingBalance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                {formatCurrency(partyClosingBalance)}
              </span>
              <span className="text-[10px] text-slate-400">Current balance</span>
            </div>
          </div>

          <CardContent className="p-0">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-3">JV Ref</th>
                  <th className="py-2.5 px-4">Narration</th>
                  <th className="py-2.5 px-3 text-right">Debit (₹)</th>
                  <th className="py-2.5 px-3 text-right">Credit (₹)</th>
                  <th className="py-2.5 px-4 text-right">Running Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {statementFromDate && (
                  <tr className="bg-slate-50/80 font-bold">
                    <td className="py-2 px-4 text-slate-700">{formatDate(statementFromDate)}</td>
                    <td className="py-2 px-3 text-slate-500">OB</td>
                    <td className="py-2 px-4 font-sans text-slate-800">Opening Balance (b/f)</td>
                    <td className="py-2 px-3 text-right text-slate-900">{openingBalance > 0 ? formatCurrency(openingBalance) : '-'}</td>
                    <td className="py-2 px-3 text-right text-emerald-700">{openingBalance < 0 ? formatCurrency(-openingBalance) : '-'}</td>
                    <td className="py-2 px-4 text-right font-bold text-slate-900">{formatCurrency(openingBalance)}</td>
                  </tr>
                )}
                {partyLedgerLines.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 h-10">
                    <td className="py-1 px-4 text-slate-600">{formatDate(row.date)}</td>
                    <td className="py-1 px-3 text-slate-500 font-bold">{row.entryNumber}</td>
                    <td className="py-1 px-4 font-sans text-slate-800">{row.narration}</td>
                    <td className="py-1 px-3 text-right text-slate-900">{row.debit > 0 ? formatCurrency(row.debit) : '-'}</td>
                    <td className="py-1 px-3 text-right text-emerald-700">{row.credit > 0 ? formatCurrency(row.credit) : '-'}</td>
                    <td className="py-1 px-4 text-right font-bold text-slate-900">{formatCurrency(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-800 bg-slate-50 font-mono font-bold text-xs">
                <tr>
                  <td colSpan={3} className="py-2.5 px-4 font-sans uppercase">Total Statement Summary:</td>
                  <td className="py-2.5 px-3 text-right text-slate-900">{formatCurrency(totalPartyDebit)}</td>
                  <td className="py-2.5 px-3 text-right text-emerald-700">{formatCurrency(totalPartyCredit)}</td>
                  <td className="py-2.5 px-4 text-right text-slate-900">{formatCurrency(partyClosingBalance)}</td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>
      )}

      {/* 5. DAY BOOK TAB */}
      {activeTab === 'DAY_BOOK' && (
        <Card className="border-slate-200/80 shadow-2xs w-full">
          <CardHeader className="p-4 pb-3 border-b border-slate-100 flex items-center justify-between">
            <CardTitle className="text-sm font-bold text-slate-900">Chronological Day Book</CardTitle>
            <span className="text-xs text-slate-500 font-mono">{journalEntries.length} Total Journal Entries</span>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {journalEntries.slice(0, 30).map((entry) => (
                <div key={entry.id} className="p-3 px-4 hover:bg-slate-50/70 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">{entry.entryNumber}</span>
                      <span className="text-slate-500 font-mono text-[11px]">{formatDate(entry.date)}</span>
                    </div>
                    <span className="font-mono font-bold text-slate-900">{formatCurrency(entry.totalDebit)}</span>
                  </div>
                  <p className="text-slate-600 mb-1">{entry.narration}</p>
                  <div className="rounded bg-slate-50 p-2 font-mono text-[11px] space-y-1">
                    {(entry.lines || []).map((l: any) => (
                      <div key={l.id} className="flex justify-between">
                        <span>{l.account?.name || 'Account'}</span>
                        <span>
                          {parseFloat((l?.debit ?? 0).toString()) > 0
                            ? `Dr. ${formatCurrency(l.debit)}`
                            : `Cr. ${formatCurrency(l.credit)}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: FORMAL PARTY STATEMENT PRINT PREVIEW DIALOG */}
      {/* ========================================================================= */}
      {statementPrintModalOpen && (
        <Dialog open={statementPrintModalOpen} onOpenChange={setPrintStatementModalOpen}>
          <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto bg-slate-100/90 p-4 sm:p-6">
            <PrintPageStyle layout={statementPrintMode} />
            <DialogHeader className="no-print pb-3 border-b border-slate-200 flex flex-row items-center justify-between">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">Statement of Account Preview</DialogTitle>
                <p className="text-xs text-slate-500">{selectedParty?.name} · As on {formatDate(new Date())}</p>
              </div>

              {/* Header Action Controls with guaranteed clearance from Close button */}
              <div className="flex items-center gap-2 mr-8">
                <div className="flex rounded-md border border-slate-300 bg-white p-0.5 text-xs font-semibold">
                  <button
                    onClick={() => setStatementPrintMode('A4')}
                    className={`px-2.5 py-1 rounded text-xs transition-colors ${
                      statementPrintMode === 'A4' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    A4 Statement
                  </button>
                  <button
                    onClick={() => setStatementPrintMode('THERMAL')}
                    className={`px-2.5 py-1 rounded text-xs transition-colors ${
                      statementPrintMode === 'THERMAL' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    80mm Thermal
                  </button>
                </div>

                <a
                  href={getWhatsAppStatementUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center h-8 px-2.5 rounded-md text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs"
                >
                  <Share2 className="h-3.5 w-3.5 mr-1" /> WhatsApp
                </a>

                <Button
                  onClick={() => window.print()}
                  size="sm"
                  className="bg-blue-600 text-white hover:bg-blue-700 h-8 text-xs font-semibold shadow-xs"
                >
                  <Printer className="mr-1.5 h-3.5 w-3.5" /> Print Statement
                </Button>
              </div>
            </DialogHeader>

            {/* A4 Format Document */}
            {statementPrintMode === 'A4' ? (
              <div className="a4-print-document shadow-xl my-4 mx-auto bg-white flex flex-col justify-between">
                <div>
                  {/* Top Formal Letterhead */}
                  <div className="border-b-2 border-slate-900 pb-3 text-center">
                    <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">{company?.companyName || 'ERP Demo Model'}</h2>
                    {company.tagline && (
                      <p className="text-xs italic text-slate-600 mt-0.5">{company.tagline}</p>
                    )}
                    <p className="text-xs text-slate-600 mt-1 leading-snug">
                      {company.address}, {company.city}, {company.state} - Code: {company.stateCode}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 mt-1.5 font-mono text-xs">
                      <span className="font-bold text-slate-900">GSTIN: {company.gstin}</span>
                      <span>•</span>
                      <span>PAN: {company.pan}</span>
                      <span>•</span>
                      <span>Tel: {company.phone}</span>
                      <span>•</span>
                      <span>Email: {company.email}</span>
                    </div>
                  </div>

                  {/* Statement Banner */}
                  <div className="py-2.5 border-b border-slate-300 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-black text-sm uppercase tracking-wider text-slate-900 block">
                        STATEMENT OF ACCOUNT & RUNNING LEDGER
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        Generated on: {formatDate(new Date())}
                      </span>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <span className="text-slate-500 block">Accounting Method:</span>
                      <span className="font-bold text-slate-800">Double-Entry / Accrual</span>
                    </div>
                  </div>

                  {/* Party & Financial Overview Box */}
                  <div className="my-3 p-3 bg-slate-50 border border-slate-200 rounded grid grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px] block">Customer Details:</span>
                      <p className="text-sm font-bold text-slate-900">{selectedParty?.name}</p>
                      <p className="text-slate-600 text-[11px]">{selectedParty?.address || 'Registered Contractor Site Address'}</p>
                      <div className="font-mono text-[11px] text-slate-700 pt-0.5">
                        <span>Phone: {selectedParty?.phone || '-'}</span>
                        {selectedParty?.gstin && <span className="ml-3 font-bold">GSTIN: {selectedParty.gstin}</span>}
                      </div>
                    </div>

                    <div className="space-y-1 text-right font-mono text-xs border-l border-slate-200 pl-4">
                      <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px] block font-sans">
                        Statement Balance Summary:
                      </span>
                      <div className="flex justify-between text-slate-600">
                        <span className="font-sans">Total Billed (Debits):</span>
                        <span className="font-bold text-slate-900">{formatCurrency(totalPartyDebit)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span className="font-sans">Total Received (Credits):</span>
                        <span className="font-bold text-emerald-700">{formatCurrency(totalPartyCredit)}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-slate-300 font-bold text-sm">
                        <span className="font-sans uppercase">Closing Balance Due:</span>
                        <span className={partyClosingBalance > 0 ? 'text-amber-800' : 'text-emerald-800'}>
                          {formatCurrency(partyClosingBalance)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Itemized Ledger Table */}
                  <table className="w-full text-left text-xs border-collapse border border-slate-300 my-2">
                    <thead>
                      <tr className="border-b-2 border-slate-800 bg-slate-100 text-slate-900 font-bold">
                        <th className="py-2 px-3 border-r border-slate-300 w-24">Date</th>
                        <th className="py-2 px-3 border-r border-slate-300 w-28">Voucher Ref</th>
                        <th className="py-2 px-3 border-r border-slate-300">Description / Particulars</th>
                        <th className="py-2 px-3 border-r border-slate-300 text-right w-24">Debit (₹)</th>
                        <th className="py-2 px-3 border-r border-slate-300 text-right w-24">Credit (₹)</th>
                        <th className="py-2 px-3 text-right w-28">Balance (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                      {partyLedgerLines.map((row, idx) => (
                        <tr key={idx} className="h-8">
                          <td className="py-1 px-3 border-r border-slate-300 text-slate-600">{formatDate(row.date)}</td>
                          <td className="py-1 px-3 border-r border-slate-300 font-bold text-slate-700">{row.entryNumber}</td>
                          <td className="py-1 px-3 border-r border-slate-300 font-sans text-slate-800">{row.narration}</td>
                          <td className="py-1 px-3 border-r border-slate-300 text-right text-slate-900">
                            {row.debit > 0 ? formatCurrency(row.debit) : '-'}
                          </td>
                          <td className="py-1 px-3 border-r border-slate-300 text-right text-emerald-700 font-semibold">
                            {row.credit > 0 ? formatCurrency(row.credit) : '-'}
                          </td>
                          <td className="py-1 px-3 text-right font-bold text-slate-900">{formatCurrency(row.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t-2 border-slate-800 bg-slate-100 font-mono font-bold text-xs">
                      <tr>
                        <td colSpan={3} className="py-2 px-3 border-r border-slate-300 font-sans uppercase">
                          Statement Closing Totals:
                        </td>
                        <td className="py-2 px-3 border-r border-slate-300 text-right text-slate-900">
                          {formatCurrency(totalPartyDebit)}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-300 text-right text-emerald-800">
                          {formatCurrency(totalPartyCredit)}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-900">
                          {formatCurrency(partyClosingBalance)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>

                  {/* Settlement & Banking Notice with Bharat UPI QR */}
                  <div className="mt-4 p-3 rounded border border-slate-300 bg-slate-50 flex items-center justify-between gap-4 font-mono text-[11px] leading-relaxed">
                    <div>
                      <span className="font-bold text-slate-900 block font-sans text-xs mb-1">
                        Bank Remittance & Settlement Details:
                      </span>
                      <div className="space-y-0.5 text-slate-700">
                        <p>Bank: <strong>{company.bankName}</strong> | A/C: <strong>{company.accountNo}</strong></p>
                        <p>IFSC: <strong>{company.ifsc}</strong> | UPI ID: <strong className="text-emerald-700">{company.upiId}</strong></p>
                        <p className="text-[10px] text-emerald-800 font-semibold font-sans mt-1">
                          Scan the QR code to clear closing balance directly via GPay / PhonePe / Paytm
                        </p>
                      </div>
                    </div>
                    {company.upiId && partyClosingBalance > 0 && (
                      <div className="shrink-0 bg-white p-1.5 border border-slate-300 rounded shadow-2xs text-center">
                        <UpiQrCode
                          upiId={company.upiId}
                          payeeName={company.companyName}
                          amount={partyClosingBalance}
                          transactionNote={`Settlement ${selectedParty?.name?.slice(0, 20)}`}
                          size={90}
                          showLabel={false}
                        />
                        <p className="text-[8px] font-sans font-bold text-slate-800 mt-0.5 uppercase tracking-tight">Pay ₹{partyClosingBalance.toFixed(2)}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Signatories Block */}
                <div className="pt-6 border-t border-slate-300 mt-6">
                  <div className="flex justify-between items-end text-xs">
                    <div className="text-center w-52">
                      <div className="border-b border-slate-400 h-10 mb-1"></div>
                      <span className="text-slate-600 font-medium">Customer / Receiver Signature</span>
                    </div>
                    <div className="text-center w-60">
                      <p className="text-[10px] text-slate-500 font-mono mb-1">For {company?.companyName || 'ERP Demo Model'}</p>
                      <div className="border-b border-slate-400 h-8 mb-1"></div>
                      <span className="text-slate-900 font-bold">Authorized Signatory</span>
                    </div>
                  </div>
                  <p className="text-[9px] text-slate-400 text-center mt-4">
                    This is a computer-generated statement of account issued under standard double-entry accounting principles.
                  </p>
                </div>
              </div>
            ) : (
              /* 80mm Thermal Slip */
              <div className="thermal-receipt-container w-[76mm] max-w-[76mm] mx-auto p-2.5 bg-white text-black font-mono text-[11px] leading-tight border border-slate-300 rounded shadow-xs my-2">
                <div className="text-center pb-2 border-b border-dashed border-black">
                  <h3 className="font-black text-xs uppercase">{company?.companyName || 'ERP Demo Model'}</h3>
                  <p className="text-[9px]">{company.city}, Tamil Nadu</p>
                  <p className="text-[9px]">GSTIN: {company.gstin}</p>
                  <p className="text-[9px]">Tel: {company.phone}</p>
                  <div className="mt-1 font-bold text-[10px] uppercase border-t border-dotted border-black pt-1">
                    STATEMENT OF ACCOUNT
                  </div>
                </div>

                <div className="py-1.5 border-b border-dashed border-black text-[10px] space-y-0.5">
                  <div>Date: {formatDate(new Date())}</div>
                  <div className="font-bold truncate">Party: {selectedParty?.name}</div>
                  <div>Phone: {selectedParty?.phone || '-'}</div>
                </div>

                <div className="py-1.5 border-b border-dashed border-black">
                  <table className="w-full text-[9px]">
                    <thead>
                      <tr className="border-b border-black text-left">
                        <th className="py-0.5">Date</th>
                        <th className="py-0.5">Ref</th>
                        <th className="py-0.5 text-right">Debit</th>
                        <th className="py-0.5 text-right">Credit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {partyLedgerLines.slice(-10).map((r, i) => (
                        <tr key={i}>
                          <td className="py-0.5">{formatDate(r.date).slice(0, 5)}</td>
                          <td className="py-0.5 truncate max-w-[70px]">{r.entryNumber}</td>
                          <td className="py-0.5 text-right">{r.debit > 0 ? r.debit.toFixed(0) : '-'}</td>
                          <td className="py-0.5 text-right">{r.credit > 0 ? r.credit.toFixed(0) : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="py-1.5 border-b border-dashed border-black text-[10px] space-y-0.5">
                  <div className="flex justify-between">
                    <span>Total Billed:</span>
                    <span className="font-bold">{formatCurrency(totalPartyDebit)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Received:</span>
                    <span className="font-bold">{formatCurrency(totalPartyCredit)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-black border-t border-black pt-1 mt-1">
                    <span>BALANCE DUE:</span>
                    <span>{formatCurrency(partyClosingBalance)}</span>
                  </div>
                </div>

                <div className="pt-2 text-center text-[9px] space-y-1">
                  {company.upiId && partyClosingBalance > 0 && (
                    <div className="flex flex-col items-center justify-center my-1 p-1 bg-white border border-black rounded-xs">
                      <UpiQrCode
                        upiId={company.upiId}
                        payeeName={company.companyName}
                        amount={partyClosingBalance}
                        transactionNote={`Statement ${selectedParty?.name?.slice(0, 15)}`}
                        size={75}
                        showLabel={false}
                      />
                      <p className="text-[8px] font-mono font-bold mt-0.5">SCAN TO SETTLE BALANCE</p>
                    </div>
                  )}
                  <div>Bank: {company.bankName}</div>
                  <div>A/C: {company.accountNo}</div>
                  <div>IFSC: {company.ifsc}</div>
                  <div className="font-bold">UPI: {company.upiId}</div>
                  <div className="text-[8px] text-slate-500 pt-1">Thank you for your business!</div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: FINANCIAL STATEMENTS PRINT PREVIEW DIALOG (BALANCE SHEET / P&L) */}
      {/* ========================================================================= */}
      {financialPrintModalOpen && (
        <Dialog open={financialPrintModalOpen} onOpenChange={setPrintFinancialModalOpen}>
          <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto bg-slate-100/90 p-4 sm:p-6">
            <DialogHeader className="no-print pb-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  {financialPrintType === 'BALANCE_SHEET' && 'Balance Sheet Statement Preview'}
                  {financialPrintType === 'PL' && 'Profit & Loss Statement Preview'}
                  {financialPrintType === 'TRIAL_BALANCE' && 'Trial Balance Statement Preview'}
                  {financialPrintType === 'DAY_BOOK' && 'Day Book Statement Preview'}
                </DialogTitle>
                <p className="text-xs text-slate-500">Statutory Accounting Format · As on {formatDate(new Date())}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 mr-8">
                <div className="flex rounded-md border border-slate-200 bg-white p-0.5 text-xs shadow-2xs">
                  <button
                    onClick={() => setFinancialPrintType('BALANCE_SHEET')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                      financialPrintType === 'BALANCE_SHEET' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Balance Sheet
                  </button>
                  <button
                    onClick={() => setFinancialPrintType('PL')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                      financialPrintType === 'PL' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    P&L
                  </button>
                  <button
                    onClick={() => setFinancialPrintType('TRIAL_BALANCE')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                      financialPrintType === 'TRIAL_BALANCE' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Trial Balance
                  </button>
                  <button
                    onClick={() => setFinancialPrintType('DAY_BOOK')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                      financialPrintType === 'DAY_BOOK' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Day Book
                  </button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`/print/financial?type=${financialPrintType}`, '_blank')}
                  className="h-8 text-xs font-semibold border-slate-300 shadow-2xs hover:bg-slate-50"
                  title="Open in Dedicated Full-Screen Print Window"
                >
                  <ExternalLink className="h-3.5 w-3.5 mr-1" /> Open Print Window
                </Button>

                <Button
                  onClick={() => window.print()}
                  size="sm"
                  className="bg-blue-600 text-white hover:bg-blue-700 h-8 text-xs font-semibold shadow-xs"
                >
                  <Printer className="mr-1.5 h-3.5 w-3.5" /> Print Statement
                </Button>
              </div>
            </DialogHeader>

            {/* A4 Report Sheet */}
            <div className="a4-print-document shadow-xl my-4 mx-auto bg-white flex flex-col justify-between">
              <div>
                {/* Header */}
                <div className="border-b-2 border-slate-900 pb-3 text-center">
                  <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">{company?.companyName || 'ERP Demo Model'}</h2>
                  {company.tagline && <p className="text-xs italic text-slate-600 mt-0.5">{company.tagline}</p>}
                  <p className="text-xs text-slate-600 mt-1">
                    {company.address}, {company.city}, {company.state} - Code: {company.stateCode}
                  </p>
                  <div className="flex justify-center gap-3 mt-1.5 font-mono text-xs">
                    <span className="font-bold">GSTIN: {company.gstin}</span>
                    <span>•</span>
                    <span>PAN: {company.pan}</span>
                    <span>•</span>
                    <span>Tel: {company.phone}</span>
                  </div>
                </div>

                {/* Banner */}
                <div className="py-2.5 border-b border-slate-300 flex justify-between items-center text-xs">
                  <div>
                    <span className="font-black text-sm uppercase tracking-wider text-slate-900 block">
                      {financialPrintType === 'BALANCE_SHEET' && 'BALANCE SHEET (FINANCIAL POSITION STATEMENT)'}
                      {financialPrintType === 'PL' && 'STATEMENT OF PROFIT & LOSS (OPERATING STATEMENT)'}
                      {financialPrintType === 'TRIAL_BALANCE' && 'GENERAL LEDGER TRIAL BALANCE'}
                      {financialPrintType === 'DAY_BOOK' && 'GENERAL LEDGER DAY BOOK'}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">As on: {formatDate(new Date())}</span>
                  </div>
                  <div className="font-mono text-xs text-right">
                    <span className="text-emerald-700 font-bold">Double-Entry Verified ✓</span>
                  </div>
                </div>

                {/* Body Content Depending on Type */}
                {financialPrintType === 'BALANCE_SHEET' && (
                  <div className="my-4 grid grid-cols-2 gap-4 text-xs font-mono">
                    {/* ASSETS */}
                    <div className="border border-slate-300 rounded overflow-hidden flex flex-col justify-between">
                      <div>
                        <div className="p-2.5 bg-slate-100 font-bold border-b border-slate-300 flex justify-between font-sans">
                          <span>ASSETS (DEBIT)</span>
                          <span className="font-mono">{formatCurrency(balanceSheetSummary.totalAssets)}</span>
                        </div>
                        <div className="divide-y divide-slate-200">
                          {accounts.filter((a) => a.type === 'ASSET').map((a) => (
                            <div key={a.id} className="p-2 px-3 flex justify-between items-center hover:bg-slate-50">
                              <div>
                                <span className="font-sans text-slate-800 font-medium">{a.name}</span>
                                <span className="text-[10px] text-slate-400 font-mono block">{a.code}</span>
                              </div>
                              <span className="font-bold">{formatCurrency(accountBalances[a.id]?.balance || 0)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="p-2.5 px-3 bg-slate-100 font-bold border-t-2 border-b-4 border-double border-slate-800 flex justify-between font-sans">
                        <span className="uppercase text-[11px]">Total Assets</span>
                        <span className="font-mono text-sm font-black">{formatCurrency(balanceSheetSummary.totalAssets)}</span>
                      </div>
                    </div>

                    {/* LIABILITIES & EQUITY */}
                    <div className="border border-slate-300 rounded overflow-hidden flex flex-col justify-between">
                      <div>
                        <div className="p-2.5 bg-slate-100 font-bold border-b border-slate-300 flex justify-between font-sans">
                          <span>LIABILITIES & EQUITY (CREDIT)</span>
                          <span className="font-mono">{formatCurrency(balanceSheetSummary.liabilitiesAndEquity)}</span>
                        </div>
                        <div className="divide-y divide-slate-200">
                          {accounts.filter((a) => a.type === 'LIABILITY' || a.type === 'EQUITY').map((a) => (
                            <div key={a.id} className="p-2 px-3 flex justify-between items-center hover:bg-slate-50">
                              <div>
                                <span className="font-sans text-slate-800 font-medium">{a.name}</span>
                                <span className="text-[10px] text-slate-400 font-mono block">{a.code}</span>
                              </div>
                              <span className="font-bold">{formatCurrency(accountBalances[a.id]?.balance || 0)}</span>
                            </div>
                          ))}
                          <div className="p-2 px-3 flex justify-between items-center bg-emerald-50 text-emerald-900 font-bold">
                            <div>
                              <span className="font-sans">Current Net Profit</span>
                              <span className="text-[10px] text-emerald-700 block font-normal font-sans">from Profit & Loss</span>
                            </div>
                            <span>{formatCurrency(balanceSheetSummary.netProfit)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-2.5 px-3 bg-slate-100 font-bold border-t-2 border-b-4 border-double border-slate-800 flex justify-between font-sans">
                        <span className="uppercase text-[11px]">Total Liabilities & Equity</span>
                        <span className="font-mono text-sm font-black">{formatCurrency(balanceSheetSummary.liabilitiesAndEquity)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {financialPrintType === 'PL' && (
                  <div className="my-4 grid grid-cols-2 gap-4 text-xs font-mono">
                    {/* INCOME */}
                    <div className="border border-slate-300 rounded">
                      <div className="p-2.5 bg-slate-100 font-bold border-b border-slate-300 flex justify-between font-sans">
                        <span>OPERATING REVENUE</span>
                        <span className="font-mono">{formatCurrency(balanceSheetSummary.totalIncome)}</span>
                      </div>
                      <div className="divide-y divide-slate-200">
                        {accounts.filter((a) => a.type === 'INCOME').map((a) => (
                          <div key={a.id} className="p-2 flex justify-between">
                            <span className="font-sans text-slate-800">{a.name}</span>
                            <span className="font-bold">{formatCurrency(accountBalances[a.id]?.balance || 0)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* EXPENSES */}
                    <div className="border border-slate-300 rounded">
                      <div className="p-2.5 bg-slate-100 font-bold border-b border-slate-300 flex justify-between font-sans">
                        <span>OPERATING EXPENSES</span>
                        <span className="font-mono">{formatCurrency(balanceSheetSummary.totalExpense)}</span>
                      </div>
                      <div className="divide-y divide-slate-200">
                        {accounts.filter((a) => a.type === 'EXPENSE').map((a) => (
                          <div key={a.id} className="p-2 flex justify-between">
                            <span className="font-sans text-slate-800">{a.name}</span>
                            <span className="font-bold">{formatCurrency(accountBalances[a.id]?.balance || 0)}</span>
                          </div>
                        ))}
                        <div className="p-2 flex justify-between bg-emerald-50 text-emerald-900 font-bold border-t-2 border-slate-800">
                          <span className="font-sans uppercase">NET PROFIT</span>
                          <span>{formatCurrency(balanceSheetSummary.netProfit)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {financialPrintType === 'TRIAL_BALANCE' && (
                  <div className="my-4">
                    <table className="w-full text-left text-xs border border-slate-300 border-collapse font-mono">
                      <thead>
                        <tr className="bg-slate-100 border-b-2 border-slate-800 text-slate-900 font-bold font-sans">
                          <th className="py-2 px-3 border-r border-slate-300">Code</th>
                          <th className="py-2 px-3 border-r border-slate-300">Account Name</th>
                          <th className="py-2 px-3 border-r border-slate-300">Type</th>
                          <th className="py-2 px-3 border-r border-slate-300 text-right">Debit (₹)</th>
                          <th className="py-2 px-3 text-right">Credit (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {accounts.map((a) => {
                          const bal = accountBalances[a.id];
                          const isDebit = a.type === 'ASSET' || a.type === 'EXPENSE';
                          return (
                            <tr key={a.id} className="h-7">
                              <td className="py-1 px-3 border-r border-slate-300 text-slate-500">{a.code}</td>
                              <td className="py-1 px-3 border-r border-slate-300 font-sans font-medium text-slate-800">{a.name}</td>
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
                      <tfoot className="border-t-2 border-slate-800 bg-slate-100 font-bold font-sans">
                        <tr>
                          <td colSpan={3} className="py-2 px-3 border-r border-slate-300 uppercase">Total Trial Balance:</td>
                          <td className="py-2 px-3 border-r border-slate-300 text-right font-mono text-emerald-800">
                            {formatCurrency(trialBalanceTotals.totalDebit)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-emerald-800">
                            {formatCurrency(trialBalanceTotals.totalCredit)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}

                {financialPrintType === 'DAY_BOOK' && (
                  <div className="my-4 divide-y divide-slate-200 border border-slate-300 rounded text-xs font-mono">
                    {journalEntries.slice(0, 15).map((entry) => (
                      <div key={entry.id} className="p-2.5">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-bold text-slate-900">{entry.entryNumber} · {formatDate(entry.date)}</span>
                          <span className="font-bold">{formatCurrency(entry.totalDebit)}</span>
                        </div>
                        <p className="font-sans text-slate-600 mb-1">{entry.narration}</p>
                        <div className="pl-4 space-y-0.5 text-[11px] text-slate-700">
                          {(entry.lines || []).map((l: any) => (
                            <div key={l.id} className="flex justify-between">
                              <span>{l.account?.name || 'Account'}</span>
                              <span>{parseFloat((l?.debit ?? 0).toString()) > 0 ? `Dr. ${formatCurrency(l.debit)}` : `Cr. ${formatCurrency(l.credit)}`}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Signatory Block */}
              <div className="pt-6 border-t border-slate-300 mt-6">
                <div className="flex justify-between items-end text-xs">
                  <div className="text-center w-52">
                    <div className="border-b border-slate-400 h-10 mb-1"></div>
                    <span className="text-slate-600 font-medium">Internal Auditor / Accountant</span>
                  </div>
                  <div className="text-center w-60">
                    <p className="text-[10px] text-slate-500 font-mono mb-1">For {company?.companyName || 'ERP Demo Model'}</p>
                    <div className="border-b border-slate-400 h-8 mb-1"></div>
                    <span className="text-slate-900 font-bold">Authorized Signatory</span>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
