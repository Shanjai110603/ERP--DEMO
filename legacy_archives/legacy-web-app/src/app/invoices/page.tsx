import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { InvoicesClient } from './invoices-client';

export const revalidate = 0;

export default async function InvoicesPage() {
  const [invoices, parties, equipment, company] = await Promise.all([
    prisma.invoice.findMany({
      include: {
        party: true,
        site: true,
        lines: { include: { item: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.party.findMany({ where: { isArchived: false }, orderBy: { name: 'asc' } }),
    prisma.equipmentItem.findMany({ where: { isArchived: false }, orderBy: { name: 'asc' } }),
    getCompanySettings(),
  ]);

  return (
    <InvoicesClient
      invoices={invoices.map((inv) => ({
        ...inv,
        subtotal: parseFloat(inv.subtotal.toString()),
        totalCgst: parseFloat(inv.totalCgst.toString()),
        totalSgst: parseFloat(inv.totalSgst.toString()),
        totalIgst: parseFloat(inv.totalIgst.toString()),
        roundOff: parseFloat(inv.roundOff.toString()),
        grandTotal: parseFloat(inv.grandTotal.toString()),
        paidAmount: parseFloat(inv.paidAmount.toString()),
        lines: inv.lines.map((l) => ({
          ...l,
          qty: parseFloat(l.qty.toString()),
          rate: parseFloat(l.rate.toString()),
          taxableAmount: parseFloat(l.taxableAmount.toString()),
          appliedGstPct: parseFloat(l.appliedGstPct.toString()),
          cgstAmount: parseFloat(l.cgstAmount.toString()),
          sgstAmount: parseFloat(l.sgstAmount.toString()),
          igstAmount: parseFloat(l.igstAmount.toString()),
          lineTotal: parseFloat(l.lineTotal.toString()),
        })),
      }))}
      parties={parties}
      equipment={equipment}
      company={company}
    />
  );
}

