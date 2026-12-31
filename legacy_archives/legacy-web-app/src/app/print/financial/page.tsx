import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { PrintFinancialView } from './print-financial-view';

export const revalidate = 0;

interface PageProps {
  searchParams: Promise<{ type?: string; autoprint?: string }>;
}

export default async function PrintFinancialPage({ searchParams }: PageProps) {
  const { type = 'BALANCE_SHEET', autoprint } = await searchParams;

  const [accounts, journalEntries, company] = await Promise.all([
    prisma.account.findMany({
      orderBy: { code: 'asc' },
    }),
    prisma.journalEntry.findMany({
      include: {
        lines: {
          include: { account: true },
        },
      },
      orderBy: { date: 'asc' },
    }),
    getCompanySettings(),
  ]);

  const serializedJournalEntries = journalEntries.map((j) => ({
    ...j,
    totalDebit: parseFloat(j.totalDebit.toString()),
    totalCredit: parseFloat(j.totalCredit.toString()),
    lines: j.lines.map((l) => ({
      ...l,
      debit: parseFloat(l.debit.toString()),
      credit: parseFloat(l.credit.toString()),
    })),
  }));

  const validTypes = ['BALANCE_SHEET', 'PL', 'TRIAL_BALANCE', 'DAY_BOOK'];
  const reportType = validTypes.includes(type) ? (type as any) : 'BALANCE_SHEET';

  return (
    <PrintFinancialView
      accounts={accounts}
      journalEntries={serializedJournalEntries}
      company={company}
      initialType={reportType}
      autoPrint={autoprint === 'true' || autoprint === '1'}
    />
  );
}
