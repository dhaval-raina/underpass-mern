import { BARRIER_STATUS_MAP } from '../constants';

interface SlaveInput {
  left_status?: number | null;
  right_status?: number | null;
}

export function isStatusClosed(status: string | number | null | undefined): boolean {
  if (status === null || status === undefined) return false;
  const s = String(status).toLowerCase().trim();
  return s === '2' || s === 'closed' || s === 'down';
}

export function isUnderpassClosed(
  barrierStatus: string | null | undefined,
  slaves: SlaveInput[] | null | undefined
): boolean {
  if (Array.isArray(slaves) && slaves.length > 0) {
    for (const slave of slaves) {
      if (
        (slave.left_status != null && isStatusClosed(slave.left_status)) ||
        (slave.right_status != null && isStatusClosed(slave.right_status))
      ) {
        return true;
      }
    }
    return false;
  }

  if (!barrierStatus) return false;
  return barrierStatus.split(',').some((code) => isStatusClosed(code.trim()));
}

export function getNormalizedBarrierStatus(
  barrierStatus: string | null | undefined,
  slaves: SlaveInput[] | null | undefined
): 'Open' | 'Closed' {
  return isUnderpassClosed(barrierStatus, slaves) ? 'Closed' : 'Open';
}

export function getBarrierStatusName(statusCode: number | string): string {
  if (typeof statusCode === 'number' || /^\d+$/.test(String(statusCode))) {
    return BARRIER_STATUS_MAP[Number(statusCode)] || 'Unknown';
  }
  const lower = String(statusCode).toLowerCase().trim();
  if (lower === 'up') return 'Open';
  if (lower === 'down') return 'Closed';
  return 'Unknown';
}

export function getFormattedBarrierStatus(
  barrierStatus: string | null | undefined,
  slaves: SlaveInput[] | null | undefined
): string {
  if (Array.isArray(slaves) && slaves.length > 0) {
    const statuses: string[] = [];
    for (const slave of slaves) {
      if (slave.left_status != null && slave.left_status !== 111) {
        statuses.push(getBarrierStatusName(slave.left_status));
      }
      if (slave.right_status != null && slave.right_status !== 111) {
        statuses.push(getBarrierStatusName(slave.right_status));
      }
    }
    if (statuses.length > 0) return statuses.join(', ');
  }
  if (!barrierStatus) return 'Open';
  return barrierStatus
    .split(',')
    .map((c) => getBarrierStatusName(c.trim()))
    .join(', ');
}

export function getRoleBasedBarrierStatus(
  barrierStatus: string | null | undefined,
  slaves: SlaveInput[] | null | undefined,
  role?: string
): string {
  if (role === 'SuperAdmin') {
    return getFormattedBarrierStatus(barrierStatus, slaves);
  }
  return getNormalizedBarrierStatus(barrierStatus, slaves);
}

export function computeWaterLevel(
  height: number | string | undefined,
  lidarDistance: number | undefined,
  submersibleValue?: number
): number {
  const h = Number(height || 0);
  const ld = lidarDistance || 0;
  if (submersibleValue != null && submersibleValue < 25) {
    return 0;
  }
  return Math.max(0, h - ld);
}
