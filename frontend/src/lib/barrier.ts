/** Check if a single barrier status code/label indicates a closed state. */
export function isStatusClosed(status: string | number | null | undefined): boolean {
  if (status === null || status === undefined) return false;
  const s = String(status).toLowerCase().trim();
  return s === '2' || s === 'closed' || s === 'down';
}

/** Determine whether an underpass is closed based on barrier status and slaves. */
export function isUnderpassClosed(
  barrierStatus: string | null | undefined,
  slaves: any[] | null | undefined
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
