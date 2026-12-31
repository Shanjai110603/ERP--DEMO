import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { LedgersClient } from './ledgers-client';

export const revalidate = 0;

export default async function LedgersPage() {
  const [accounts, journalEntries, parties, company] = await Promise.all([
    prisma.account.findMany({
      orderBy: { code: 'asc' },
    }),
    prisma.journalEntry.findMany({
      include: {
        lines: {
          include: { account: true },
        },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.party.findMany({
      where: { isArchived: false },
      orderBy: { name: 'asc' },
    }),
    getCompanySettings(),
  ]);

  return (
    <LedgersClient
      accounts={accounts}
      journalEntries={journalEntries.map((j) => ({
        ...j,
        totalDebit: parseFloat(j.totalDebit.toString()),
        totalCredit: parseFloat(j.totalCredit.toString()),
        lines: j.lines.map((l) => ({
          ...l,
          debit: parseFloat(l.debit.toString()),
          credit: parseFloat(l.credit.toString()),
        })),
      }))}
      parties={parties}
      company={company}
    />
  );
}

