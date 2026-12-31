'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import {
  Search,
  Truck,
  Receipt,
  Users,
  Wrench,
  Boxes,
  FileSpreadsheet,
  Settings,
  X,
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items?: { id: string; name: string; sku: string }[];
  parties?: { id: string; name: string; phone: string }[];
  invoices?: { id: string; invoiceNo: string; partyName: string }[];
  challans?: { id: string; dcNumber: string; partyName: string }[];
}

export function CommandPalette({
  open,
  onOpenChange,
  items = [],
  parties = [],
  invoices = [],
  challans = [],
}: CommandPaletteProps) {
  const router = useRouter();

  const handleSelect = (url: string) => {
    onOpenChange(false);
    router.push(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 overflow-hidden max-w-xl border-slate-700 bg-slate-900 text-white shadow-2xl">
        <Command className="w-full flex flex-col focus:outline-none">
          <div className="flex items-center border-b border-slate-800 px-4 py-3">
            <Search className="mr-3 h-4 w-4 shrink-0 text-slate-400" />
            <Command.Input
              placeholder="Type to search items, parties, challans, or jump to page... (Esc to close)"
              className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
            />
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 text-xs space-y-1">
            <Command.Empty className="py-6 text-center text-slate-400">
              No matching records found.
            </Command.Empty>

            <Command.Group heading="Navigation Shortcuts" className="text-slate-400 font-semibold px-2 py-1 uppercase text-[10px] tracking-wider">
              <Command.Item
                onSelect={() => handleSelect('/')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <Boxes className="mr-2 h-4 w-4 text-emerald-400" />
                Live Yard Stock & Dashboard (Alt+D)
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/challans?action=new-outward')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <Truck className="mr-2 h-4 w-4 text-blue-400" />
                New Outward Dispatch Challan (Alt+C)
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/billing')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <Receipt className="mr-2 h-4 w-4 text-amber-400" />
                Rental Billing Generator (Alt+I)
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/quotations')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4 text-cyan-400" />
                Rate Quotations & Agreements (Alt+Q)
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/invoices')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <Receipt className="mr-2 h-4 w-4 text-indigo-400" />
                Tax Invoices & Credit Notes (Alt+V)
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/equipment')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <Boxes className="mr-2 h-4 w-4 text-emerald-300" />
                Equipment Inventory & Fleet (Alt+E)
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/ledgers')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4 text-teal-400" />
                Ledgers, P&L & Balance Sheet (Alt+L)
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/repair')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <Wrench className="mr-2 h-4 w-4 text-rose-400" />
                Repair Bay & Maintenance (Alt+R)
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/parties')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <Users className="mr-2 h-4 w-4 text-purple-400" />
                Contractors & Multi-Site Holdings
              </Command.Item>
              <Command.Item
                onSelect={() => handleSelect('/settings')}
                className="flex items-center px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
              >
                <Settings className="mr-2 h-4 w-4 text-slate-400" />
                Company Settings (Profile & Backup)
              </Command.Item>
            </Command.Group>

            {items.length > 0 && (
              <Command.Group heading="Equipment Inventory" className="text-slate-400 font-semibold px-2 py-1 uppercase text-[10px] tracking-wider mt-2">
                {items.map((item) => (
                  <Command.Item
                    key={item.id}
                    value={`${item.name} ${item.sku}`}
                    onSelect={() => handleSelect(`/equipment?edit=${item.id}`)}
                    className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
                  >
                    <div className="flex items-center gap-2">
                      <Boxes className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{item.name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">{item.sku}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {parties.length > 0 && (
              <Command.Group heading="Contractors & Clients" className="text-slate-400 font-semibold px-2 py-1 uppercase text-[10px] tracking-wider mt-2">
                {parties.map((p) => (
                  <Command.Item
                    key={p.id}
                    value={`${p.name} ${p.phone || ''}`}
                    onSelect={() => handleSelect('/parties')}
                    className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
                  >
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-purple-400" />
                      <span>{p.name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">{p.phone}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {challans.length > 0 && (
              <Command.Group heading="Delivery Challans" className="text-slate-400 font-semibold px-2 py-1 uppercase text-[10px] tracking-wider mt-2">
                {challans.map((c) => (
                  <Command.Item
                    key={c.id}
                    value={`${c.dcNumber} ${c.partyName || ''}`}
                    onSelect={() => handleSelect('/challans')}
                    className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
                  >
                    <div className="flex items-center gap-2">
                      <Truck className="h-3.5 w-3.5 text-blue-400" />
                      <span className="font-mono font-bold text-slate-100">{c.dcNumber}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 truncate max-w-[160px]">{c.partyName}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {invoices.length > 0 && (
              <Command.Group heading="Tax Invoices" className="text-slate-400 font-semibold px-2 py-1 uppercase text-[10px] tracking-wider mt-2">
                {invoices.map((i) => (
                  <Command.Item
                    key={i.id}
                    value={`${i.invoiceNo} ${i.partyName || ''}`}
                    onSelect={() => handleSelect('/invoices')}
                    className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-slate-800 cursor-pointer text-slate-200"
                  >
                    <div className="flex items-center gap-2">
                      <Receipt className="h-3.5 w-3.5 text-amber-400" />
                      <span className="font-mono font-bold text-slate-100">{i.invoiceNo}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 truncate max-w-[160px]">{i.partyName}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

