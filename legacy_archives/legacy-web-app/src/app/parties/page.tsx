import { prisma } from '@/lib/db';
import { PartiesClient } from './parties-client';

export const revalidate = 0;

export default async function PartiesPage() {
  const parties = await prisma.party.findMany({
    where: { isArchived: false },
    include: {
      sites: true,
      rentalBatches: {
        where: { status: 'ACTIVE' },
        include: { item: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  return (
    <PartiesClient
      parties={parties.map((p) => ({
        ...p,
        creditLimit: parseFloat(p.creditLimit.toString()),
        cautionDepositBalance: parseFloat(p.cautionDepositBalance.toString()),
      }))}
    />
  );
}

