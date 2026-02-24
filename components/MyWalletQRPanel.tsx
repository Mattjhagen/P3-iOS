import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useWalletContext } from '../wallet/WalletContext';
import type { WalletState } from '../types';
import { Button } from './Button';

interface MyWalletQRPanelProps {
  /** When not using WagmiProvider (legacy), pass wallet and onConnect from parent */
  wallet?: WalletState | null;
  onConnect?: () => void;
}

export const MyWalletQRPanel: React.FC<MyWalletQRPanelProps> = ({ wallet: walletProp, onConnect }) => {
  const context = useWalletContext();
  const wallet = context?.wallet ?? walletProp ?? null;
  const openConnectModal = context?.openConnectModal ?? onConnect;
  const [copied, setCopied] = useState(false);

  const address = wallet?.isConnected && wallet?.address ? wallet.address : null;
  const handleConnect = () => openConnectModal?.();

  const handleCopy = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  if (!address) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-black/40 p-6 text-center">
        <h3 className="text-lg font-bold text-white mb-2">My Wallet QR</h3>
        <p className="text-zinc-400 text-sm mb-4">Connect a wallet to show your receive address and QR code.</p>
        {openConnectModal && (
          <Button variant="primary" size="sm" onClick={handleConnect}>
            Connect Wallet
          </Button>
        )}
      </div>
    );
  }

  const qrValue = address; // plain address for receive; use ethereum:${address} for payment URI if needed

  return (
    <div className="rounded-2xl border border-zinc-800 bg-black/40 p-6">
      <h3 className="text-lg font-bold text-white mb-4">My Wallet QR</h3>
      <div className="flex flex-col items-center gap-4">
        <div className="rounded-xl bg-white p-3">
          <QRCodeSVG value={qrValue} size={180} level="M" fgColor="#0a0a0a" bgColor="#ffffff" />
        </div>
        <p className="text-zinc-400 text-xs font-mono break-all text-center max-w-[260px]">
          {address}
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleCopy}
          className="border border-zinc-700"
        >
          {copied ? 'Copied!' : 'Copy address'}
        </Button>
      </div>
    </div>
  );
};
