import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { notFound } from 'next/navigation';
import { PrintStatementView } from './print-statement-view';

export const revalidate = 0;

interface PageProps {
  searchParams: Promise<{ partyId?: string; from?: string; to?: string; autoprint?: string }>;
}

export default async function PrintStatementPage({ searchParams }: PageProps) {
  const { partyId, from, to, autoprint } = await searchParams;

  if (!partyId) {
    notFound();
  }

  const [party, company, journalEntries] = await Promise.all([
    prisma.party.findUnique({
      where: { id: partyId },
    }),
    getCompanySettings(),
    prisma.journalEntry.findMany({
      where: {
        lines: {
          some: { partyId },
        },
      },
      include: {
        lines: {
          include: { account: true },
        },
      },
      orderBy: { date: 'asc' },
    }),
  ]);

  if (!party) {
    notFound();
  }

  const serializedParty = {
    ...party,
    creditLimit: parseFloat(party.creditLimit.toString()),
    cautionDepositBalance: parseFloat(party.cautionDepositBalance.toString()),
  };

  const serializedEntries = journalEntries.map((e) => ({
    ...e,
    totalDebit: parseFloat(e.totalDebit.toString()),
    totalCredit: parseFloat(e.totalCredit.toString()),
    lines: e.lines.map((l) => ({
      ...l,
      debit: parseFloat(l.debit.toString()),
      credit: parseFloat(l.credit.toString()),
    })),
  }));

  return (
    <PrintStatementView
      party={serializedParty}
      company={company}
      journalEntries={serializedEntries}
      fromDate={from || ''}
      toDate={to || ''}
      autoPrint={autoprint === 'true' || autoprint === '1'}
    />
  );
}
