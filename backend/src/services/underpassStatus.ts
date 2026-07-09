import { logger } from '../utils/logger';
import prisma from '../config/db';

const OFFLINE_THRESHOLD_MINUTES = 15;

export async function checkUnderpassStatuses(): Promise<void> {
  const underpasses = await prisma.underpass.findMany({
    where: {
      status: true,
      underpass_name: { not: { contains: 'Test' } },
      id: { notIn: [44, 45] },
    },
    select: { id: true, underpass_name: true, underpass_status: true },
  });

  for (const u of underpasses) {
    const latest = await prisma.underpassHistory.findFirst({
      where: { u_id: u.id },
      orderBy: { created_at: 'desc' },
      select: { created_at: true },
    });

    if (!latest) continue;

    const minutesSince = (Date.now() - new Date(latest.created_at).getTime()) / 60000;
    const isOffline = minutesSince > OFFLINE_THRESHOLD_MINUTES;
    const newStatus = isOffline ? 0 : 1;

    if (u.underpass_status !== newStatus) {
      await prisma.underpass.update({
        where: { id: u.id },
        data: {
          underpass_status: newStatus,
          underpass_status_updated_at: new Date(),
        },
      });
      logger.info({ underpass_id: u.id, name: u.underpass_name, status: newStatus === 1 ? 'online' : 'offline' }, 'underpass status changed');
    }
  }
}
