import React, { useState, useEffect, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from './Button';
import { WalletDepositApi, DepositAddressResult, DepositTransactionItem } from '../services/walletDepositService';
import { supabase } from '../supabaseClient';

const CHAIN_ASSET_OPTIONS: { chain: string; asset: string; label: string }[] = [
  { chain: 'ethereum', asset: 'ETH', label: 'Ethereum (ETH)' },
  { chain: 'ethereum', asset: 'USDC', label: 'Ethereum (USDC)' },
];

interface DepositScreenProps {
  onBack?: () => void;
  userId: string;
}

export const DepositScreen: React.FC<DepositScreenProps> = ({ onBack, userId }) => {
  const [chainAsset, setChainAsset] = useState(CHAIN_ASSET_OPTIONS[0]);
  const [addressResult, setAddressResult] = useState<DepositAddressResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [pendingDeposits, setPendingDeposits] = useState<DepositTransactionItem[]>([]);
  const [loadingPending, setLoadingPending] = useState(false);

  const fetchAddress = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const data = await WalletDepositApi.getDepositAddress(chainAsset.chain, chainAsset.asset);
      setAddressResult(data);
    } catch (e: any) {
      setError(e?.message || 'Failed to load deposit address.');
      setAddressResult(null);
    } finally {
      setLoading(false);
    }
  }, [chainAsset.chain, chainAsset.asset]);

  const fetchPending = useCallback(async () => {
    setLoadingPending(true);
    try {
      const list = await WalletDepositApi.listDepositTransactions({ status: 'pending', limit: 20 });
      setPendingDeposits(list);
    } catch {
      setPendingDeposits([]);
    } finally {
      setLoadingPending(false);
    }
  }, []);

  useEffect(() => {
    fetchAddress();
  }, [fetchAddress]);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  useEffect(() => {
    const channel = supabase
      .channel('deposit_ledger')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'deposit_ledger_transactions',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchPending();
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchPending]);

  const handleCopy = async () => {
    if (!addressResult?.address) return;
    try {
      await navigator.clipboard.writeText(addressResult.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-6 pb-10">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="text-zinc-400 hover:text-white text-sm flex items-center gap-1"
        >
          ← Back
        </button>
      )}
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Crypto Deposit</h2>
        <p className="text-zinc-500 text-sm mt-1">Receive {chainAsset.asset} on {chainAsset.chain}. Send only this asset on this network.</p>
      </div>

      <div className="glass-panel p-6 rounded-2xl border border-zinc-800/50 space-y-4">
        <label className="block text-xs text-zinc-500 uppercase tracking-wider font-bold">Chain & Asset</label>
        <select
          value={`${chainAsset.chain}:${chainAsset.asset}`}
          onChange={(e) => {
            const v = e.target.value;
            const opt = CHAIN_ASSET_OPTIONS.find((o) => `${o.chain}:${o.asset}` === v);
            if (opt) setChainAsset(opt);
          }}
          className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white focus:border-[#00e599] outline-none"
        >
          {CHAIN_ASSET_OPTIONS.map((opt) => (
            <option key={`${opt.chain}-${opt.asset}`} value={`${opt.chain}:${opt.asset}`}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading && (
        <div className="glass-panel p-8 rounded-2xl border border-zinc-800/50 text-center text-zinc-400">
          Loading deposit address…
        </div>
      )}

      {!loading && addressResult && (
        <div className="glass-panel p-6 rounded-2xl border border-zinc-800/50 space-y-6">
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm font-bold text-white">
              {addressResult.chain} · {addressResult.asset}
            </p>
            <div className="rounded-xl bg-white p-3">
              <QRCodeSVG
                value={addressResult.qr_payload}
                size={200}
                level="M"
                fgColor="#0a0a0a"
                bgColor="#ffffff"
              />
            </div>
            <div className="w-full flex flex-col sm:flex-row gap-2 items-center">
              <p className="flex-1 text-zinc-400 text-xs font-mono break-all text-center sm:text-left">
                {addressResult.address}
              </p>
              <Button variant="secondary" size="sm" onClick={handleCopy}>
                {copied ? 'Copied' : 'Copy address'}
              </Button>
            </div>
            {addressResult.tag && (
              <p className="text-xs text-zinc-500">
                Memo / tag: <span className="font-mono">{addressResult.tag}</span>
              </p>
            )}
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 text-amber-200 text-xs">
            <strong>Warning:</strong> Send only <strong>{addressResult.asset}</strong> on <strong>{addressResult.chain}</strong>. Sending any other asset or using a different network may result in loss of funds.
          </div>
        </div>
      )}

      <div className="glass-panel p-6 rounded-2xl border border-zinc-800/50">
        <h3 className="text-lg font-bold text-white border-b border-zinc-800 pb-3 mb-4">Pending deposits</h3>
        {loadingPending && pendingDeposits.length === 0 && (
          <p className="text-zinc-500 text-sm">Loading…</p>
        )}
        {!loadingPending && pendingDeposits.length === 0 && (
          <p className="text-zinc-500 text-sm">No pending deposits. They will appear here and update when confirmed.</p>
        )}
        {pendingDeposits.length > 0 && (
          <ul className="space-y-2">
            {pendingDeposits.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/50 border border-zinc-800"
              >
                <div>
                  <span className="text-white font-medium">{tx.amount} {tx.asset}</span>
                  <span className="text-zinc-500 text-xs ml-2">{tx.chain}</span>
                </div>
                <span className="text-xs text-amber-400">
                  {tx.status} · {tx.confirmations} conf
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
