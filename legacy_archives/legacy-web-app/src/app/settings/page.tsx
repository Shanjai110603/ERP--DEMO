import { prisma } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { SettingsClient } from './settings-client';

export const revalidate = 0;

export default async function SettingsPage() {
  const [company, taxGroups] = await Promise.all([
    getCompanySettings(),
    prisma.taxGroup.findMany({ orderBy: { name: 'asc' } }),
  ]);

  return (
    <SettingsClient
      company={company}
      taxGroups={taxGroups.map((tg) => ({
        ...tg,
        defaultGstRate: parseFloat(tg.defaultGstRate.toString()),
      }))}
    />
  );
}

