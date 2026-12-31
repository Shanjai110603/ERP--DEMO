import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { ClientShell } from '@/components/layout/client-shell';

const inter = {
  variable: '--font-sans',
};

const jetbrainsMono = {
  variable: '--font-mono',
};

export const metadata: Metadata = {
  title: 'ERP Demo Model - Scaffolding & Rental ERP',
  description: 'Production-Grade Scaffolding & Machinery Rental ERP with Double-Entry Accounting',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ERP Demo Model',
  },
};

export const viewport: Viewport = {
  themeColor: '#0F172A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let company: any = null;
  let searchItems: any[] = [];
  let searchParties: any[] = [];
  let searchChallans: any[] = [];
  let searchInvoices: any[] = [];

  try {
    const [companyRecord, items, parties, challans, invoices] = await Promise.all([
      getCompanySettings(),
      prisma.equipmentItem.findMany({
        where: { isArchived: false },
        select: { id: true, name: true, sku: true },
        take: 60,
        orderBy: { name: 'asc' },
      }),
      prisma.party.findMany({
        where: { isArchived: false },
        select: { id: true, name: true, phone: true },
        take: 60,
        orderBy: { name: 'asc' },
      }),
      prisma.challan.findMany({
        select: { id: true, dcNumber: true, party: { select: { name: true } } },
        take: 60,
        orderBy: { challanDate: 'desc' },
      }),
      prisma.invoice.findMany({
        select: { id: true, invoiceNo: true, party: { select: { name: true } } },
        take: 60,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    company = companyRecord;
    searchItems = items;
    searchParties = parties;
    searchChallans = challans;
    searchInvoices = invoices;
  } catch (err) {
    console.error('Error fetching layout data:', err);
  }

  const activeCompany = company || await getCompanySettings();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-slate-50 text-slate-900`}>
        <ClientShell
          companyName={activeCompany.companyName}
          gstin={activeCompany.gstin}
          items={searchItems}
          parties={searchParties}
          challans={searchChallans.map((c) => ({ id: c.id, dcNumber: c.dcNumber, partyName: c.party?.name || '' }))}
          invoices={searchInvoices.map((i) => ({ id: i.id, invoiceNo: i.invoiceNo, partyName: i.party?.name || '' }))}
        >
          {children}
        </ClientShell>

        <Script
          id="sw-register"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function(err) {
                    console.log('SW registration failed: ', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
