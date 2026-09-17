import { describe, it, expect } from 'vitest';
import { getAvatarColors, getInitials } from '@/components/users/underpass-admin-details-dialog';

describe('UnderpassAdminDetailsDialog helpers', () => {
  it('extracts initials correctly for single word names', () => {
    expect(getInitials('Admin')).toBe('AD');
    expect(getInitials('South')).toBe('SO');
  });

  it('extracts initials correctly for multi-word names', () => {
    expect(getInitials('South West Zone')).toBe('SZ');
    expect(getInitials('Monsoon Control')).toBe('MC');
    expect(getInitials('Test temp')).toBe('TT');
  });

  it('handles empty or missing name gracefully', () => {
    expect(getInitials('')).toBe('U');
  });

  it('generates consistent gradient classes', () => {
    const color1 = getAvatarColors('South West Zone', 1);
    const color2 = getAvatarColors('South West Zone', 1);
    expect(color1).toBe(color2);
    expect(typeof color1).toBe('string');
    expect(color1).toContain('from-');
  });
});
