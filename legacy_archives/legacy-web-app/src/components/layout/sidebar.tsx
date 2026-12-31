'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Truck,
  Users,
  FileText,
  Receipt,
  FileCheck2,
  Wrench,
  PackageCheck,
  CreditCard,
  BookOpenText,
  RefreshCw,
  ShieldAlert,
  Settings,
  ChevronLeft,
  ChevronRight,
  HardHat,
  Boxes,
  Layers,
  CircleDot,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string;
}

interface NavGroup {
  priority: string;
  title: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    priority: 'P0',
    title: 'Operations',
    items: [
      { name: 'Live Yard Stock', href: '/', icon: LayoutDashboard, shortcut: 'Alt+D' },
      { name: 'Challans & Gate Pass', href: '/challans', icon: Truck, shortcut: 'Alt+C' },
      { name: 'Parties & Sites', href: '/parties', icon: Users },
      { name: 'Quotations', href: '/quotations', icon: FileText, shortcut: 'Alt+Q' },
    ],
  },
  {
    priority: 'P1',
    title: 'Billing & Tax',
    items: [
      { name: 'Rental Billing', href: '/billing', icon: Receipt, shortcut: 'Alt+I' },
      { name: 'Invoices & Notes', href: '/invoices', icon: FileCheck2, shortcut: 'Alt+V' },
    ],
  },
  {
    priority: 'P2',
    title: 'Inventory & Workshop',
    items: [
      { name: 'Equipment & Kits', href: '/equipment', icon: Boxes, shortcut: 'Alt+E' },
      { name: 'Repair & Maintenance', href: '/repair', icon: Wrench, shortcut: 'Alt+R' },
      { name: 'Purchases & CapEx', href: '/purchases', icon: PackageCheck },
    ],
  },
  {
    priority: 'P2',
    title: 'Accounting & Compliance',
    items: [
      { name: 'Vouchers & Receipts', href: '/vouchers', icon: CreditCard },
      { name: 'Ledgers & Statements', href: '/ledgers', icon: BookOpenText, shortcut: 'Alt+L' },
      { name: 'GST & Tally Sync', href: '/gst', icon: RefreshCw },
    ],
  },
  {
    priority: 'P3',
    title: 'System & Config',
    items: [
      { name: 'Audit Trail', href: '/audit-trail', icon: ShieldAlert },
      { name: 'Company Settings', href: '/settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  companyName?: string;
  gstin?: string;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  companyName = 'ERP Demo Model',
  gstin = '33AABCS1429B1Z5',
}: SidebarProps) {
  const pathname = usePathname();
  const displayBrand = companyName || 'ERP Demo Model';

  return (
    <aside
      className={cn(
        'fixed top-0 left-0 z-40 h-screen transition-all duration-200 ease-out flex flex-col fluent-sidebar select-none no-print',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Brand Header */}
      <div className="flex h-13 items-center justify-between border-b border-black/[0.06] px-3">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden hover:opacity-85 transition-opacity">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#107C41] text-white font-bold shadow-xs">
            <HardHat className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="text-[12px] font-bold tracking-tight text-slate-900 uppercase truncate max-w-[130px]" title={displayBrand}>
                {displayBrand}
              </span>
              <span className="text-[10px] text-slate-500 font-mono truncate max-w-[130px]">
                {gstin ? `GST: ${gstin.slice(0, 10)}` : 'Yard System'}
              </span>
            </div>
          )}
        </Link>

        <button
          onClick={onToggleCollapse}
          className="rounded-md p-1.5 text-slate-500 hover:bg-black/[0.05] hover:text-slate-900 transition-colors focus:outline-hidden"
          title={collapsed ? 'Expand Sidebar (Ctrl+B)' : 'Collapse Sidebar (Ctrl+B)'}
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Nav Items List — Windows 11 Navigation Rail Layout */}
      <div className="flex-1 overflow-y-auto py-2.5 px-1.5 space-y-3.5">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-0.5">
            {!collapsed && (
              <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                <span>{group.title}</span>
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

              return (
                <div key={item.href} className="relative group">
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center rounded-md text-[12px] transition-all duration-120 relative',
                      collapsed ? 'justify-center p-2' : 'justify-between px-2.5 py-1.5',
                      isActive
                        ? 'bg-black/[0.05] text-slate-900 font-semibold'
                        : 'text-slate-600 hover:bg-black/[0.035] hover:text-slate-900 font-normal'
                    )}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          isActive ? 'text-[#107C41]' : 'text-slate-500 group-hover:text-slate-800'
                        )}
                      />
                      {!collapsed && <span className="truncate">{item.name}</span>}
                    </div>

                    {!collapsed && item.shortcut && (
                      <span className="text-[9px] font-mono px-1 rounded bg-black/[0.04] text-slate-400 group-hover:text-slate-600">
                        {item.shortcut}
                      </span>
                    )}

                    {/* Windows 11 Fluent Active Indicator Pill */}
                    {isActive && (
                      <div className="absolute left-0.5 top-1.5 bottom-1.5 w-[3px] bg-[#107C41] rounded-full" />
                    )}
                  </Link>

                  {/* Flyout Tooltip in Collapsed Mode */}
                  {collapsed && (
                    <div className="fixed left-16 ml-2 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold shadow-xl whitespace-nowrap z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
                      <span>{item.name}</span>
                      {item.shortcut && (
                        <span className="text-[10px] bg-slate-800 px-1 py-0.5 rounded text-slate-400 font-mono">
                          {item.shortcut}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Windows 11 User Profile Footer Card */}
      {!collapsed ? (
        <div className="p-2 border-t border-black/[0.06] bg-black/[0.015]">
          <div className="rounded-lg bg-white border border-black/[0.06] p-2 flex items-center gap-2 shadow-2xs">
            <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center justify-center shrink-0">
              A
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-bold text-slate-900 truncate">Yard Administrator</div>
              <div className="text-[9.5px] text-emerald-700 font-medium truncate flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                Coimbatore Yard Live
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-2 border-t border-black/[0.06] flex justify-center">
          <div className="h-7 w-7 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center justify-center shadow-2xs" title="Yard Administrator - Online">
            A
          </div>
        </div>
      )}
    </aside>
  );
}
