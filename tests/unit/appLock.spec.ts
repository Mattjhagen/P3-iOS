import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    storage.set(key, value);
  },
  removeItem: (key: string) => {
    storage.delete(key);
  },
  length: 0,
  clear: () => storage.clear(),
  key: () => null,
};
vi.stubGlobal('localStorage', localStorageMock);

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'web' },
}));

import {
  getLockState,
  setPin,
  verifyPin,
  isNativePlatform,
  shouldLockNow,
} from '../../services/appLock';

describe('appLock', () => {
  beforeEach(() => {
    storage.clear();
  });

  describe('isNativePlatform', () => {
    it('returns false on web', () => {
      expect(isNativePlatform()).toBe(false);
    });
  });

  describe('getLockState', () => {
    it('returns disabled when no storage keys', async () => {
      const state = await getLockState();
      expect(state).toEqual({ enabled: false, biometricsEnabled: false });
    });
  });

  describe('setPin and verifyPin', () => {
    it('stores salted hash and verifyPin returns true for correct PIN', async () => {
      await setPin('123456');
      const ok = await verifyPin('123456');
      expect(ok).toBe(true);
    });

    it('verifyPin returns false for wrong PIN', async () => {
      await setPin('123456');
      const ok = await verifyPin('000000');
      expect(ok).toBe(false);
    });

    it('rejects non-6-digit PIN in setPin', async () => {
      const ok = await setPin('12345');
      expect(ok).toBe(false);
    });
  });

  describe('shouldLockNow', () => {
    it('returns false when timeout is 0', () => {
      expect(shouldLockNow(null, 0)).toBe(false);
      expect(shouldLockNow(Date.now(), 0)).toBe(false);
    });

    it('returns true when lastUnlockAt is null and timeout > 0', () => {
      expect(shouldLockNow(null, 5)).toBe(true);
    });

    it('returns true when elapsed >= timeout minutes', () => {
      const fiveMinutesAgo = Date.now() - 6 * 60 * 1000;
      expect(shouldLockNow(fiveMinutesAgo, 5)).toBe(true);
    });

    it('returns false when elapsed < timeout minutes', () => {
      const twoMinutesAgo = Date.now() - 2 * 60 * 1000;
      expect(shouldLockNow(twoMinutesAgo, 5)).toBe(false);
    });
  });
});
