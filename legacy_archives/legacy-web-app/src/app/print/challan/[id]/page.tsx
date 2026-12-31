import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { notFound } from 'next/navigation';
import { PrintChallanView } from './print-challan-view';

export const revalidate = 0;

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ layout?: string; autoprint?: string }>;
}

export default async function PrintChallanPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { layout = 'A4', autoprint } = await searchParams;

  const [challan, company] = await Promise.all([
    prisma.challan.findUnique({
      where: { id },
      include: {
        party: true,
        fromSite: true,
        toSite: true,
        lines: {
          include: {
            item: true,
          },
        },
      },
    }),
    getCompanySettings(),
  ]);

  if (!challan) {
    notFound();
  }

  return (
    <PrintChallanView
      challan={challan}
      company={company}
      initialLayout={layout === 'THERMAL' ? 'THERMAL' : 'A4'}
      autoPrint={autoprint === 'true' || autoprint === '1'}
    />
  );
}
