'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Search, Plus, Truck, Receipt, Sparkles, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface HeaderProps {
  companyName: string;
  gstin: string;
  onOpenCommand: () => void;
}

export function Header({ companyName, gstin, onOpenCommand }: HeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 flex h-12 w-full items-center justify-between border-b border-black/[0.06] fluent-acrylic px-4 select-none no-print">
      {/* Left: Organization Identity & Status */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-1.5 text-xs text-slate-800 font-semibold">
          <Building2 className="h-3.5 w-3.5 text-slate-500" />
          <span className="truncate max-w-[180px]">{companyName}</span>
        </div>
        <div className="h-3 w-[1px] bg-slate-300" />
        <span className="text-[10.5px] font-mono text-slate-500">
          GSTIN: <strong className="text-slate-700">{gstin}</strong>
        </span>
      </div>

      {/* Center: Windows 11 Fluent Search Box */}
      <div className="flex items-center flex-1 max-w-sm mx-4">
        <button
          onClick={onOpenCommand}
          className="flex w-full items-center justify-between rounded-lg border border-black/[0.07] bg-white/70 hover:bg-white hover:border-black/[0.12] px-2.5 py-1 text-xs text-slate-500 transition-all shadow-2xs group"
        >
          <div className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600 transition-colors" />
            <span className="text-[11.5px]">Search fleet, parties, challans, bills...</span>
          </div>
          <kbd className="pointer-events-none rounded border border-black/[0.08] bg-black/[0.03] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-500">
            Ctrl + K
          </kbd>
        </button>
      </div>

      {/* Right: Quick Action Buttons in Fluent Styling */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => router.push('/challans?action=new-outward')}
          className="h-7 px-2.5 rounded-lg border border-black/[0.08] bg-white hover:bg-black/[0.03] text-xs font-semibold text-slate-700 transition-all flex items-center gap-1.5 shadow-2xs"
          title="Create Outward Dispatch Challan (Alt+C)"
        >
          <Truck className="h-3.5 w-3.5 text-emerald-700" />
          <span className="text-[11.5px]">+ Outward DC</span>
          <kbd className="hidden lg:inline-block rounded bg-black/[0.04] px-1 py-0.2 font-mono text-[9px] text-slate-400">
            Alt+C
          </kbd>
        </button>

        <button
          onClick={() => router.push('/billing')}
          className="h-7 px-3 rounded-lg bg-[#107C41] hover:bg-[#0F703B] text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs"
          title="Open Rental Billing Generator (Alt+I)"
        >
          <Receipt className="h-3.5 w-3.5" />
          <span className="text-[11.5px]">+ Generate Bill</span>
          <kbd className="hidden lg:inline-block rounded bg-emerald-900/40 px-1 py-0.2 font-mono text-[9px] text-emerald-100">
            Alt+I
          </kbd>
        </button>
      </div>
    </header>
  );
}
