'use client';

import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { CommandPalette } from './command-palette';
import { cn } from '@/lib/utils';

interface ClientShellProps {
  children: React.ReactNode;
  companyName: string;
  gstin: string;
  items?: { id: string; name: string; sku: string }[];
  parties?: { id: string; name: string; phone: string }[];
  invoices?: { id: string; invoiceNo: string; partyName: string }[];
  challans?: { id: string; dcNumber: string; partyName: string }[];
}

export function ClientShell({
  children,
  companyName,
  gstin,
  items = [],
  parties = [],
  invoices = [],
  challans = [],
}: ClientShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);

  // If viewing a dedicated print window route, render plain document container
  if (pathname?.startsWith('/print')) {
    return <div className="min-h-screen bg-slate-100 print:bg-white text-slate-900">{children}</div>;
  }

  // Auto-heal stale bundle chunks on route transition after build/deploy
  React.useEffect(() => {
    const handleChunkError = (e: ErrorEvent | PromiseRejectionEvent) => {
      const message = 'message' in e ? e.message : (e.reason?.message || '');
      if (
        typeof message === 'string' &&
        (message.includes('ChunkLoadError') ||
          message.includes('Loading chunk') ||
          message.includes('Failed to fetch dynamically imported module') ||
          message.includes('Cannot find module'))
      ) {
        const lastReload = sessionStorage.getItem('last_chunk_reload');
        const now = Date.now();
        if (!lastReload || now - parseInt(lastReload, 10) > 8000) {
          sessionStorage.setItem('last_chunk_reload', now.toString());
          window.location.reload();
        }
      }
    };
    window.addEventListener('error', handleChunkError);
    window.addEventListener('unhandledrejection', handleChunkError);
    return () => {
      window.removeEventListener('error', handleChunkError);
      window.removeEventListener('unhandledrejection', handleChunkError);
    };
  }, []);

  // Global Keyboard Shortcuts (Alt+C, Alt+I, Ctrl+K)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K or Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }

      // Ctrl+B for Sidebar toggle
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setCollapsed((prev) => !prev);
      }

      // Alt+C for Outward Challan
      if (e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        router.push('/challans?action=new-outward');
      }

      // Alt+I for Billing Generator
      if (e.altKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        router.push('/billing');
      }

      // Alt+Q for Quotations
      if (e.altKey && e.key.toLowerCase() === 'q') {
        e.preventDefault();
        router.push('/quotations');
      }

      // Alt+V for Invoices
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        router.push('/invoices');
      }

      // Alt+L for Ledgers & Statements
      if (e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        router.push('/ledgers');
      }

      // Alt+E for Equipment Inventory
      if (e.altKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        router.push('/equipment');
      }

      // Alt+R for Repair & Maintenance
      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        router.push('/repair');
      }

      // Alt+D for Live Yard Stock Dashboard
      if (e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        router.push('/');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F3F3F3] text-slate-900 flex selection:bg-emerald-100 selection:text-emerald-900">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        companyName={companyName}
        gstin={gstin}
      />

      {/* Main Body */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200 ease-out',
          collapsed ? 'pl-16' : 'pl-60'
        )}
      >
        <Header
          companyName={companyName}
          gstin={gstin}
          onOpenCommand={() => setCommandOpen(true)}
        />
        <main className="flex-1 p-5 overflow-x-hidden">{children}</main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        items={items}
        parties={parties}
        invoices={invoices}
        challans={challans}
      />
    </div>
  );
}

