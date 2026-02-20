import crypto from 'crypto';
import { supabase } from '../config/supabase';
import { config } from '../config/config';
import logger from '../utils/logger';
import { WalletDepositService } from './walletDepositService';
import { UserDataService } from './userDataService';
import { FinancePersistenceService } from './financePersistenceService';

const CONFIRMED_STATUS = 'confirmed';
const THRESHOLD = config.deposit.confirmationThreshold ?? 12;

export interface NormalizedDepositEvent {
  provider_event_id: string;
  tx_hash: string | null;
  address: string;
  chain: string;
  asset: string;
  amount: number;
  confirmations: number;
  status: string;
}

/**
 * Verify webhook signature. If DEPOSIT_WEBHOOK_SECRET is set, expect header x-deposit-signature = HMAC-SHA256(secret, rawBody).
 * For demo provider without secret, accept all.
 */
export function verifyDepositWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  provider: string
): boolean {
  const secret = (config.deposit?.webhookSecret || '').trim();
  if (!secret) return true;
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const received = Buffer.from(signatureHeader, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (received.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(received, expectedBuf);
}

/**
 * Parse provider payload into normalized event. Demo provider expects:
 * { provider_event_id, tx_hash?, address, chain, asset, amount, confirmations?, status? }
 */
export function normalizeDepositEvent(payload: any, provider: string): NormalizedDepositEvent | null {
  const id = payload?.provider_event_id ?? payload?.id ?? payload?.event_id;
  const address = payload?.address ?? payload?.to ?? payload?.destination;
  const chain = payload?.chain ?? payload?.network ?? payload?.chain_id;
  const asset = payload?.asset ?? payload?.currency ?? payload?.symbol;
  const amount = Number(payload?.amount ?? payload?.value ?? 0);
  if (!id || !address || !chain || !asset || !Number.isFinite(amount)) return null;
  return {
    provider_event_id: String(id),
    tx_hash: payload?.tx_hash ?? payload?.txHash ?? payload?.transaction_id ?? null,
    address: String(address),
    chain: String(chain).toLowerCase(),
    asset: String(asset).toUpperCase(),
    amount,
    confirmations: Math.max(0, Number(payload?.confirmations ?? payload?.confirmations_count ?? 0)),
    status: String(payload?.status ?? 'pending').toLowerCase(),
  };
}

export const DepositWebhookService = {
  async processDepositWebhook(
    provider: string,
    rawBody: Buffer,
    signatureHeader: string | undefined
  ): Promise<void> {
    if (!verifyDepositWebhookSignature(rawBody, signatureHeader, provider)) {
      throw new Error('Invalid webhook signature.');
    }
    let payload: any;
    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch {
      throw new Error('Invalid JSON body.');
    }
    const event = normalizeDepositEvent(payload, provider);
    if (!event) {
      await supabase.from('webhook_deadletter').insert({
        provider,
        raw_body: payload,
        reason: 'normalize_failed',
      });
      return;
    }

    const row = await WalletDepositService.findDepositAddressByAddressAndChain(
      event.address,
      event.chain
    );
    if (!row) {
      await supabase.from('webhook_deadletter').insert({
        provider,
        raw_body: payload,
        reason: 'address_not_found',
      });
      return;
    }

    const userId = row.user_id;
    const status =
      event.confirmations >= THRESHOLD || event.status === 'confirmed' || event.status === 'completed'
        ? CONFIRMED_STATUS
        : 'pending';

    const { data: upserted, error: upsertErr } = await supabase
      .from('deposit_ledger_transactions')
      .upsert(
        {
          user_id: userId,
          type: 'deposit',
          provider,
          chain: event.chain,
          asset: event.asset,
          amount: event.amount,
          status,
          provider_event_id: event.provider_event_id,
          tx_hash: event.tx_hash,
          confirmations: event.confirmations,
          raw_event: payload,
        },
        { onConflict: 'provider_event_id' }
      )
      .select('id, status')
      .maybeSingle();

    if (upsertErr) {
      logger.error({ err: upsertErr, provider_event_id: event.provider_event_id }, 'deposit_ledger upsert failed');
      throw new Error('Failed to persist deposit event.');
    }

    if (status === CONFIRMED_STATUS && upserted) {
      const { data: existingLedger } = await supabase
        .from('ledger_transactions')
        .select('id')
        .eq('external_event_id', event.provider_event_id)
        .eq('type', 'deposit')
        .limit(1)
        .maybeSingle();
      if (existingLedger) return;

      const profile = await UserDataService.getProfile(userId);
        const currentBalance = Number(profile.balance || 0);
        const amountUsd = event.amount;
        const nextBalance = Math.round((currentBalance + amountUsd) * 100) / 100;
        await UserDataService.updateProfile(userId, (p) => ({
          ...p,
          balance: nextBalance,
        }));
        await FinancePersistenceService.insertLedgerTransaction({
          userId,
          type: 'deposit',
          amountUsd,
          feeUsd: 0,
          netAmountUsd: amountUsd,
          status: 'completed',
          provider: `CRYPTO_${provider}`,
          referenceId: upserted.id,
          externalEventId: event.provider_event_id,
          metadata: { chain: event.chain, asset: event.asset, tx_hash: event.tx_hash },
        });
        logger.info(
          { userId, amountUsd, provider_event_id: event.provider_event_id },
          'Deposit credited to balance'
        );
    }
  },
};
