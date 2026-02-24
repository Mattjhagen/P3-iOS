import { supabase } from '../supabaseClient';
import { frontendEnv } from './env';
import { RuntimeConfigService } from './runtimeConfigService';

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');
const normalizeBackendBaseUrl = (value: string) =>
  trimTrailingSlash(value).replace(/\/api$/i, '');

const getBackendBaseUrl = () =>
  normalizeBackendBaseUrl(
    RuntimeConfigService.getEffectiveValue('BACKEND_URL', frontendEnv.VITE_BACKEND_URL)
  );

const getAuthToken = async (): Promise<string | null> => {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token ?? null;
  } catch {
    return null;
  }
};

export interface ConnectStatus {
  stripe_account_id: string | null;
  stripe_onboarded: boolean;
}

export interface CreateAccountLinkResult {
  url: string;
  accountId: string;
}

export interface CreatePayoutResult {
  requestId: string | null;
  ledgerId: string | null;
  method: string;
  grossAmountUsd: number;
  feeUsd: number;
  payoutAmountUsd: number;
  provider: string;
  providerReference: string | null;
  balanceUsd: number;
  destination: string;
}

async function connectFetch<T>(
  path: string,
  options: { method?: string; body?: object } = {}
): Promise<T> {
  const token = await getAuthToken();
  if (!token) throw new Error('Please sign in to continue.');
  const res = await fetch(`${getBackendBaseUrl()}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Request failed.');
  if (!data?.success) throw new Error(data?.error || 'Request failed.');
  return data.data as T;
}

export const ConnectService = {
  getStatus: (): Promise<ConnectStatus> =>
    connectFetch<ConnectStatus>('/api/connect/status'),

  createAccountLink: (): Promise<CreateAccountLinkResult> =>
    connectFetch<CreateAccountLinkResult>('/api/connect/create-account-link', {
      method: 'POST',
    }),

  createPayout: (amountUsd: number): Promise<CreatePayoutResult> =>
    connectFetch<CreatePayoutResult>('/api/connect/payouts/create', {
      method: 'POST',
      body: { amountUsd },
    }),
};
