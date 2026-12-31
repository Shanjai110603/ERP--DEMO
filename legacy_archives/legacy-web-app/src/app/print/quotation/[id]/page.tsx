import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { notFound } from 'next/navigation';
import { PrintQuotationView } from './print-quotation-view';

export const revalidate = 0;

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ layout?: string; autoprint?: string }>;
}

export default async function PrintQuotationPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { layout = 'A4', autoprint } = await searchParams;

  const [quotation, company] = await Promise.all([
    prisma.quotation.findUnique({
      where: { id },
      include: {
        party: true,
        lines: {
          include: {
            item: true,
          },
        },
      },
    }),
    getCompanySettings(),
  ]);

  if (!quotation) {
    notFound();
  }

  const serializedQuotation = {
    ...quotation,
    transportFee: parseFloat(quotation.transportFee.toString()),
    cautionDeposit: parseFloat(quotation.cautionDeposit.toString()),
    lines: quotation.lines.map((l) => ({
      ...l,
      agreedDailyRate: parseFloat(l.agreedDailyRate.toString()),
      agreedMonthlyRate: parseFloat(l.agreedMonthlyRate.toString()),
      item: l.item
        ? {
            ...l.item,
            dailyRate: parseFloat(l.item.dailyRate.toString()),
            monthlyRate: parseFloat(l.item.monthlyRate.toString()),
          }
        : null,
    })),
  };

  return (
    <PrintQuotationView
      quotation={serializedQuotation}
      company={company}
      initialLayout={layout === 'THERMAL' ? 'THERMAL' : 'A4'}
      autoPrint={autoprint === 'true' || autoprint === '1'}
    />
  );
}
