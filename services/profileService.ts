import type { UserProfile } from '../types';
import { PersistenceService } from './persistence';

const PROFILE_LOAD_TIMEOUT_MS = 10_000;

export const isDev = (): boolean =>
  typeof import.meta !== 'undefined' && Boolean((import.meta as any).env?.DEV);

export const devLog = (tag: string, ...args: unknown[]): void => {
  if (isDev()) {
    console.log(`[${tag}]`, ...args);
  }
};

export interface EnsureProfileOptions {
  pendingReferralCode?: string | null;
  timeoutMs?: number;
}

export interface EnsureProfileResult {
  profile: UserProfile | null;
  error: string | null;
}

const isRlsOrPermissionError = (err: unknown): boolean => {
  const msg = String((err as any)?.message ?? '').toLowerCase();
  const code = String((err as any)?.code ?? '');
  return (
    msg.includes('row-level security') ||
    msg.includes('policy') ||
    msg.includes('permission denied') ||
    msg.includes('access denied') ||
    code === '42501' ||
    code === 'PGRST301' ||
    (err as any)?.status === 401 ||
    (err as any)?.status === 403
  );
};

const isVerifiedAccountGuardError = (err: unknown): boolean => {
  const msg = String((err as any)?.message ?? '').toLowerCase();
  return (
    msg.includes('email_already_bound_to_verified_account') ||
    msg.includes('verified_account_requires_unique_email')
  );
};

/**
 * Ensures the current user has a profile: fetches or creates it with timeout and error handling.
 * Never throws; always returns { profile, error }.
 */
export const ensureProfile = async (
  authUser: any,
  options: EnsureProfileOptions = {}
): Promise<EnsureProfileResult> => {
  const { pendingReferralCode = null, timeoutMs = PROFILE_LOAD_TIMEOUT_MS } = options;

  if (!authUser?.id) {
    devLog('profile', 'failure: no session');
    return { profile: null, error: 'No session' };
  }

  devLog('profile', 'start');

  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('Profile load timed out')), timeoutMs);
  });

  try {
    const profilePromise = PersistenceService.loadUser(authUser, pendingReferralCode);
    const profile = await Promise.race([profilePromise, timeoutPromise]);
    devLog('profile', 'success');
    return { profile, error: null };
  } catch (e) {
    if (isVerifiedAccountGuardError(e)) {
      const message =
        (e as Error)?.message ??
        'This identity is already associated with a KYC-verified account. Please sign in using your linked account.';
      devLog('profile', 'failure:', message);
      return { profile: null, error: message };
    }
    if (isRlsOrPermissionError(e)) {
      devLog('profile', 'failure: RLS/permission', (e as any)?.message ?? e);
      return {
        profile: null,
        error: 'Profile access denied. Check RLS policies.',
      };
    }
    const message = e instanceof Error ? e.message : String(e);
    devLog('profile', 'failure:', message);
    return { profile: null, error: message || 'Failed to load profile' };
  }
};
