import { supabase } from '../config/supabase';
import logger from '../utils/logger';

const DEFAULT_PROVIDER = 'demo';

export interface DepositAddressRow {
  id: string;
  user_id: string;
  provider: string;
  chain: string;
  asset: string;
  address: string;
  tag: string | null;
  qr_payload: string;
  provider_address_id: string | null;
}

export interface WalletAccountRow {
  id: string;
  user_id: string;
  provider: string;
  provider_account_id: string;
}

function buildQrPayload(chain: string, address: string): string {
  const c = (chain || '').toLowerCase();
  if (c === 'bitcoin' || c === 'btc') return `bitcoin:${address}`;
  if (['ethereum', 'eth', 'polygon', 'matic', 'arbitrum', 'optimism', 'base'].includes(c)) {
    return `ethereum:${address}`;
  }
  return address;
}

/**
 * Demo provider: deterministic address per (userId, chain, asset) for testing.
 * Replace with real provider API (e.g. Fireblocks, Circle) in production.
 */
function ensureDemoWalletAccount(userId: string): Promise<string> {
  return Promise.resolve(`demo_${userId.replace(/-/g, '')}`);
}

function requestDemoDepositAddress(
  userId: string,
  providerAccountId: string,
  chain: string,
  asset: string
): Promise<{ address: string; tag?: string; providerAddressId: string }> {
  const seed = `${userId}:${chain}:${asset}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i);
    hash = (hash << 5) - hash + c;
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).padStart(40, '0').slice(-40);
  const prefix = chain.toLowerCase() === 'bitcoin' ? 'bc1' : '0x';
  const address = prefix + hex;
  return Promise.resolve({
    address,
    providerAddressId: `demo_addr_${providerAccountId}_${chain}_${asset}`,
  });
}

export const WalletDepositService = {
  async getOrCreateDepositAddress(
    userId: string,
    chain: string,
    asset: string,
    provider: string = DEFAULT_PROVIDER
  ): Promise<{ chain: string; asset: string; address: string; tag?: string; qr_payload: string }> {
    const chainNorm = (chain || '').trim().toLowerCase();
    const assetNorm = (asset || '').trim().toUpperCase();
    if (!chainNorm || !assetNorm) {
      throw new Error('chain and asset are required.');
    }

    const { data: existing } = await supabase
      .from('deposit_addresses')
      .select('*')
      .eq('user_id', userId)
      .eq('provider', provider)
      .eq('chain', chainNorm)
      .eq('asset', assetNorm)
      .maybeSingle();

    if (existing) {
      return {
        chain: existing.chain,
        asset: existing.asset,
        address: existing.address,
        ...(existing.tag ? { tag: existing.tag } : {}),
        qr_payload: existing.qr_payload,
      };
    }

    let walletAccount: WalletAccountRow | null = null;
    const { data: accountRow } = await supabase
      .from('wallet_accounts')
      .select('*')
      .eq('user_id', userId)
      .eq('provider', provider)
      .maybeSingle();
    walletAccount = accountRow as WalletAccountRow | null;

    if (!walletAccount) {
      const providerAccountId = await ensureDemoWalletAccount(userId);
      const { data: inserted, error: insertErr } = await supabase
        .from('wallet_accounts')
        .insert({
          user_id: userId,
          provider,
          provider_account_id: providerAccountId,
        })
        .select('*')
        .maybeSingle();
      if (insertErr) {
        if ((insertErr as any).code === '23505') {
          const { data: retry } = await supabase
            .from('wallet_accounts')
            .select('*')
            .eq('user_id', userId)
            .eq('provider', provider)
            .maybeSingle();
          walletAccount = retry as WalletAccountRow | null;
        } else {
          logger.error({ err: insertErr }, 'wallet_accounts insert failed');
          throw new Error('Failed to create wallet account.');
        }
      } else {
        walletAccount = inserted as WalletAccountRow;
      }
    }

    const { address, tag, providerAddressId } = await requestDemoDepositAddress(
      userId,
      walletAccount!.provider_account_id,
      chainNorm,
      assetNorm
    );
    const qr_payload = buildQrPayload(chainNorm, address);

    const { error: addrErr } = await supabase.from('deposit_addresses').insert({
      user_id: userId,
      provider,
      chain: chainNorm,
      asset: assetNorm,
      address,
      tag: tag || null,
      qr_payload,
      provider_address_id: providerAddressId,
    });

    if (addrErr) {
      if ((addrErr as any).code === '23505') {
        const { data: again } = await supabase
          .from('deposit_addresses')
          .select('*')
          .eq('user_id', userId)
          .eq('provider', provider)
          .eq('chain', chainNorm)
          .eq('asset', assetNorm)
          .maybeSingle();
        if (again) {
          return {
            chain: again.chain,
            asset: again.asset,
            address: again.address,
            ...(again.tag ? { tag: again.tag } : {}),
            qr_payload: again.qr_payload,
          };
        }
      }
      logger.error({ err: addrErr }, 'deposit_addresses insert failed');
      throw new Error('Failed to create deposit address.');
    }

    return { chain: chainNorm, asset: assetNorm, address, ...(tag ? { tag } : {}), qr_payload };
  },

  async listDepositTransactions(
    userId: string,
    options: { status?: string; limit?: number } = {}
  ): Promise<Array<{
    id: string;
    chain: string;
    asset: string;
    amount: string;
    status: string;
    tx_hash: string | null;
    confirmations: number;
    created_at: string;
  }>> {
    const limit = Math.min(100, Math.max(1, options.limit || 50));
    let query = supabase
      .from('deposit_ledger_transactions')
      .select('id, chain, asset, amount, status, tx_hash, confirmations, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (options.status) {
      query = query.eq('status', options.status);
    }
    const { data, error } = await query;
    if (error) throw new Error(`Failed to list deposit transactions: ${error.message}`);
    return (data || []).map((r: any) => ({
      id: r.id,
      chain: r.chain,
      asset: r.asset,
      amount: String(r.amount),
      status: r.status,
      tx_hash: r.tx_hash,
      confirmations: r.confirmations ?? 0,
      created_at: r.created_at,
    }));
  },

  async findDepositAddressByAddressAndChain(
    address: string,
    chain: string
  ): Promise<DepositAddressRow | null> {
    const { data } = await supabase
      .from('deposit_addresses')
      .select('*')
      .eq('address', address)
      .eq('chain', (chain || '').toLowerCase())
      .maybeSingle();
    return data as DepositAddressRow | null;
  },
};
