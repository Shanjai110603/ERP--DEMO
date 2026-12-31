import { prisma } from '@/lib/db';
import { AuditTrailClient } from './audit-trail-client';

export const revalidate = 0;

export default async function AuditTrailPage() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return <AuditTrailClient logs={logs} />;
}
