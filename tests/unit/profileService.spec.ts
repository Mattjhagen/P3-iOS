import { beforeEach, describe, expect, it, vi } from 'vitest';

const loadUserMock = vi.hoisted(() => vi.fn());

vi.mock('../../services/persistence', () => ({
  PersistenceService: {
    loadUser: (...args: unknown[]) => loadUserMock(...args),
  },
}));

import { ensureProfile } from '../../services/profileService';

const mockAuthUser = { id: 'user-1', email: 'u@example.com' };
const mockProfile = {
  id: 'user-1',
  name: 'User',
  email: 'u@example.com',
  income: 0,
  balance: 0,
  employmentStatus: 'Unemployed',
  financialHistory: '',
  reputationScore: 50,
  successfulRepayments: 0,
  currentStreak: 0,
  badges: [],
  kycTier: 'Tier 0 (Unverified)' as any,
  kycStatus: 'UNVERIFIED' as any,
  kycLimit: 0,
  referrals: [],
};

describe('profileService', () => {
  beforeEach(() => {
    loadUserMock.mockReset();
  });

  describe('ensureProfile', () => {
    it('returns profile and null error when loadUser resolves', async () => {
      loadUserMock.mockResolvedValueOnce(mockProfile);

      const result = await ensureProfile(mockAuthUser);

      expect(result.profile).toEqual(mockProfile);
      expect(result.error).toBeNull();
      expect(loadUserMock).toHaveBeenCalledWith(mockAuthUser, null);
    });

    it('passes pendingReferralCode to loadUser', async () => {
      loadUserMock.mockResolvedValueOnce(mockProfile);

      await ensureProfile(mockAuthUser, { pendingReferralCode: 'REF123' });

      expect(loadUserMock).toHaveBeenCalledWith(mockAuthUser, 'REF123');
    });

    it('returns no session when authUser is null', async () => {
      const result = await ensureProfile(null);

      expect(result.profile).toBeNull();
      expect(result.error).toBe('No session');
      expect(loadUserMock).not.toHaveBeenCalled();
    });

    it('returns no session when authUser has no id', async () => {
      const result = await ensureProfile({ email: 'x@x.com' });

      expect(result.profile).toBeNull();
      expect(result.error).toBe('No session');
      expect(loadUserMock).not.toHaveBeenCalled();
    });

    it('returns error when loadUser rejects', async () => {
      loadUserMock.mockRejectedValueOnce(new Error('Network error'));

      const result = await ensureProfile(mockAuthUser);

      expect(result.profile).toBeNull();
      expect(result.error).toBe('Network error');
    });

    it('returns error and does not hang when loadUser never resolves (timeout)', async () => {
      loadUserMock.mockImplementation(() => new Promise(() => {}));

      const result = await ensureProfile(mockAuthUser, { timeoutMs: 50 });

      expect(result.profile).toBeNull();
      expect(result.error).toBe('Profile load timed out');
    });

    it('returns RLS message for permission-denied style errors', async () => {
      loadUserMock.mockRejectedValueOnce(
        Object.assign(new Error('permission denied for table users'), { code: '42501' })
      );

      const result = await ensureProfile(mockAuthUser);

      expect(result.profile).toBeNull();
      expect(result.error).toBe('Profile access denied. Check RLS policies.');
    });

    it('returns verified-account message for verified account guard errors', async () => {
      loadUserMock.mockRejectedValueOnce(
        new Error('email_already_bound_to_verified_account')
      );

      const result = await ensureProfile(mockAuthUser);

      expect(result.profile).toBeNull();
      expect(result.error).toBe('email_already_bound_to_verified_account');
    });
  });
});
