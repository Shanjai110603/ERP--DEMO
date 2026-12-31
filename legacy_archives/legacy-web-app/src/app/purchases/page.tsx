import { prisma } from '@/lib/db';
import { PurchasesClient } from './purchases-client';

export const revalidate = 0;

export default async function PurchasesPage() {
  const [purchases, equipment] = await Promise.all([
    prisma.vendorPurchase.findMany({
      orderBy: { purchaseDate: 'desc' },
    }),
    prisma.equipmentItem.findMany({
      where: { isArchived: false },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <PurchasesClient
      purchases={purchases.map((p) => ({
        ...p,
        totalAmount: parseFloat(p.totalAmount.toString()),
        gstAmount: parseFloat(p.gstAmount.toString()),
      }))}
      equipment={equipment}
    />
  );
}

