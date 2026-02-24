import { supabase } from '../supabaseClient';
import { RuntimeConfigService } from './runtimeConfigService';
import { frontendEnv } from './env';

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

export interface DepositAddressResult {
  chain: string;
  asset: string;
  address: string;
  tag?: string;
  qr_payload: string;
}

export interface DepositTransactionItem {
  id: string;
  chain: string;
  asset: string;
  amount: string;
  status: string;
  tx_hash: string | null;
  confirmations: number;
  created_at: string;
}

async function walletFetch<T>(
  path: string,
  options: { method?: string; body?: object; query?: Record<string, string> } = {}
): Promise<T> {
  const token = await getAuthToken();
  if (!token) throw new Error('Please sign in to continue.');
  const url = new URL(`${getBackendBaseUrl()}${path}`);
  if (options.query) {
    Object.entries(options.query).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  const res = await fetch(url.toString(), {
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

export const WalletDepositApi = {
  getDepositAddress: (chain: string, asset: string): Promise<DepositAddressResult> =>
    walletFetch<DepositAddressResult>('/api/wallet/deposit-address', {
      method: 'POST',
      body: { chain, asset },
    }),

  listDepositTransactions: (params?: { status?: string; limit?: number }): Promise<DepositTransactionItem[]> => {
    const query: Record<string, string> = {};
    if (params?.status) query.status = params.status;
    if (params?.limit) query.limit = String(params.limit);
    return walletFetch<DepositTransactionItem[]>('/api/wallet/deposit-transactions', { query });
  },
};
