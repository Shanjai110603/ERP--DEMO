import { prisma } from '@/lib/db';
import { VouchersClient } from './vouchers-client';

export const revalidate = 0;

export default async function VouchersPage() {
  const [vouchers, parties, invoices] = await Promise.all([
    prisma.voucher.findMany({
      include: { party: true, invoice: true },
      orderBy: { date: 'desc' },
    }),
    prisma.party.findMany({ where: { isArchived: false }, orderBy: { name: 'asc' } }),
    prisma.invoice.findMany({
      where: { status: { in: ['UNPAID', 'PARTIAL'] } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return (
    <VouchersClient
      vouchers={vouchers.map((v) => ({
        ...v,
        amount: parseFloat(v.amount.toString()),
      }))}
      parties={parties}
      invoices={invoices.map((inv) => ({
        ...inv,
        grandTotal: parseFloat(inv.grandTotal.toString()),
        paidAmount: parseFloat(inv.paidAmount.toString()),
      }))}
    />
  );
}

