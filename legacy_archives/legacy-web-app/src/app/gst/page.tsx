import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { GstClient } from './gst-client';

export const revalidate = 0;

export default async function GstPage() {
  const [invoices, company, purchases] = await Promise.all([
    prisma.invoice.findMany({
      include: {
        party: true,
        lines: { include: { item: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    getCompanySettings(),
    prisma.vendorPurchase.findMany({
      orderBy: { purchaseDate: 'desc' },
    }),
  ]);

  return (
    <GstClient
      invoices={invoices.map((inv) => ({
        ...inv,
        subtotal: parseFloat(inv.subtotal.toString()),
        totalCgst: parseFloat(inv.totalCgst.toString()),
        totalSgst: parseFloat(inv.totalSgst.toString()),
        totalIgst: parseFloat(inv.totalIgst.toString()),
        roundOff: parseFloat(inv.roundOff.toString()),
        grandTotal: parseFloat(inv.grandTotal.toString()),
        lines: inv.lines.map((l) => ({
          ...l,
          qty: parseFloat(l.qty.toString()),
          rate: parseFloat(l.rate.toString()),
          taxableAmount: parseFloat(l.taxableAmount.toString()),
          appliedGstPct: parseFloat(l.appliedGstPct.toString()),
        })),
      }))}
      purchases={purchases.map((p) => {
        const gst = parseFloat(p.gstAmount.toString());
        const total = parseFloat(p.totalAmount.toString());
        const isInterState = p.vendorGstin ? !p.vendorGstin.startsWith('33') : false;
        return {
          ...p,
          taxableSubtotal: total - gst,
          cgstAmount: isInterState ? 0 : gst / 2,
          sgstAmount: isInterState ? 0 : gst / 2,
          igstAmount: isInterState ? gst : 0,
          grandTotal: total,
        };
      })}
      company={company}
    />
  );
}

