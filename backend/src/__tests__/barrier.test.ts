import { describe, it, expect } from 'vitest';
import {
  isStatusClosed,
  isUnderpassClosed,
  getNormalizedBarrierStatus,
  getBarrierStatusName,
  getFormattedBarrierStatus,
  getRoleBasedBarrierStatus,
  computeWaterLevel,
} from '../services/barrier';

describe('isStatusClosed', () => {
  it('returns true for "2"', () => {
    expect(isStatusClosed('2')).toBe(true);
  });

  it('returns true for "closed"', () => {
    expect(isStatusClosed('closed')).toBe(true);
  });

  it('returns true for "down"', () => {
    expect(isStatusClosed('down')).toBe(true);
  });

  it('returns true for number 2', () => {
    expect(isStatusClosed(2)).toBe(true);
  });

  it('returns false for "1"', () => {
    expect(isStatusClosed('1')).toBe(false);
  });

  it('returns false for "open"', () => {
    expect(isStatusClosed('open')).toBe(false);
  });

  it('returns false for null', () => {
    expect(isStatusClosed(null)).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(isStatusClosed(undefined)).toBe(false);
  });
});

describe('isUnderpassClosed', () => {
  it('returns true when slaves have left_status 2', () => {
    const result = isUnderpassClosed(null, [{ left_status: 2, right_status: 1 }]);
    expect(result).toBe(true);
  });

  it('returns true when slaves have right_status 2', () => {
    const result = isUnderpassClosed(null, [{ left_status: 1, right_status: 2 }]);
    expect(result).toBe(true);
  });

  it('returns false when all slaves are open', () => {
    const result = isUnderpassClosed(null, [{ left_status: 1, right_status: 1 }]);
    expect(result).toBe(false);
  });

  it('returns true when barrierStatus string contains "closed"', () => {
    const result = isUnderpassClosed('closed', null);
    expect(result).toBe(true);
  });

  it('returns false when barrierStatus is null and slaves is null', () => {
    const result = isUnderpassClosed(null, null);
    expect(result).toBe(false);
  });

  it('returns false for empty slaves array', () => {
    const result = isUnderpassClosed(null, []);
    expect(result).toBe(false);
  });
});

describe('getNormalizedBarrierStatus', () => {
  it('returns "Closed" when underpass is closed via slaves', () => {
    const result = getNormalizedBarrierStatus(null, [{ left_status: 2 }]);
    expect(result).toBe('Closed');
  });

  it('returns "Open" when underpass is open', () => {
    const result = getNormalizedBarrierStatus('1', []);
    expect(result).toBe('Open');
  });

  it('returns "Open" when no barrier data exists', () => {
    const result = getNormalizedBarrierStatus(null, null);
    expect(result).toBe('Open');
  });
});

describe('getBarrierStatusName', () => {
  it('returns "Open" for code 1', () => {
    expect(getBarrierStatusName(1)).toBe('Open');
  });

  it('returns "Closed" for code 2', () => {
    expect(getBarrierStatusName(2)).toBe('Closed');
  });

  it('returns "Fault" for code 6', () => {
    expect(getBarrierStatusName(6)).toBe('Fault');
  });

  it('returns "Comm Loss" for code 7', () => {
    expect(getBarrierStatusName(7)).toBe('Comm Loss');
  });

  it('returns "Closed" for string "down"', () => {
    expect(getBarrierStatusName('down')).toBe('Closed');
  });

  it('returns "Open" for string "up"', () => {
    expect(getBarrierStatusName('up')).toBe('Open');
  });
});

describe('getFormattedBarrierStatus', () => {
  it('returns comma-joined statuses from slaves', () => {
    const slaves = [
      { left_status: 1, right_status: 2 },
      { left_status: 3, right_status: 1 },
    ];
    const result = getFormattedBarrierStatus(null, slaves);
    expect(result).toBe('Open, Closed, Other, Open');
  });

  it('filters out code 111', () => {
    const slaves = [{ left_status: 111, right_status: 1 }];
    const result = getFormattedBarrierStatus(null, slaves);
    expect(result).toBe('Open');
  });

  it('returns normalized status when no slave data', () => {
    const result = getFormattedBarrierStatus(null, []);
    expect(result).toBe('Open');
  });
});

describe('getRoleBasedBarrierStatus', () => {
  it('returns detailed status for SuperAdmin', () => {
    const slaves = [{ left_status: 1, right_status: 2 }];
    const result = getRoleBasedBarrierStatus(null, slaves, 'SuperAdmin');
    expect(result).toBe('Open, Closed');
  });

  it('returns simple Open/Closed for non-SuperAdmin', () => {
    const result = getRoleBasedBarrierStatus('closed', [], 'Visitor');
    expect(result).toBe('Closed');
  });

  it('returns detailed for undefined role', () => {
    const slaves = [{ left_status: 1 }];
    const result = getRoleBasedBarrierStatus(null, slaves, undefined);
    expect(result).toBe('Open');
  });
});

describe('computeWaterLevel', () => {
  it('returns height - lidarDistance when positive', () => {
    expect(computeWaterLevel(100, 30)).toBe(70);
  });

  it('returns 0 when lidarDistance exceeds height', () => {
    expect(computeWaterLevel(100, 150)).toBe(0);
  });

  it('returns 0 when submersibleValue < 25', () => {
    expect(computeWaterLevel(100, 30, 10)).toBe(0);
  });

  it('return height - lidarDistance when submersibleValue >= 25', () => {
    expect(computeWaterLevel(100, 30, 30)).toBe(70);
  });

  it('handles undefined height', () => {
    expect(computeWaterLevel(undefined, 30)).toBe(0);
  });
});