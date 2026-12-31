import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { notFound } from 'next/navigation';
import { PrintInvoiceView } from './print-invoice-view';

export const revalidate = 0;

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ layout?: string; autoprint?: string }>;
}

export default async function PrintInvoicePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { layout = 'A4', autoprint } = await searchParams;

  const [invoice, company] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        party: true,
        lines: true,
      },
    }),
    getCompanySettings(),
  ]);

  if (!invoice) {
    notFound();
  }

  const serializedInvoice = {
    ...invoice,
    subtotal: parseFloat(invoice.subtotal.toString()),
    totalCgst: parseFloat(invoice.totalCgst.toString()),
    totalSgst: parseFloat(invoice.totalSgst.toString()),
    totalIgst: parseFloat(invoice.totalIgst.toString()),
    roundOff: parseFloat(invoice.roundOff.toString()),
    grandTotal: parseFloat(invoice.grandTotal.toString()),
    paidAmount: parseFloat(invoice.paidAmount.toString()),
    lines: invoice.lines.map((l) => ({
      ...l,
      rate: parseFloat(l.rate.toString()),
      taxableAmount: parseFloat(l.taxableAmount.toString()),
      cgstAmount: parseFloat(l.cgstAmount.toString()),
      sgstAmount: parseFloat(l.sgstAmount.toString()),
      igstAmount: parseFloat(l.igstAmount.toString()),
      lineTotal: parseFloat(l.lineTotal.toString()),
    })),
  };

  return (
    <PrintInvoiceView
      invoice={serializedInvoice}
      company={company}
      initialLayout={layout === 'THERMAL' ? 'THERMAL' : 'A4'}
      autoPrint={autoprint === 'true' || autoprint === '1'}
    />
  );
}
