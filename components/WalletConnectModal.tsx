import React, { useState } from 'react';
import { connectMetamask, connectCoinbase } from '../services/walletService';
import {
  connectWithWalletConnect,
  isWalletConnectConfigured,
} from '../wallet/walletConnect';
import { WalletState } from '../types';
import { useIsMobile } from '../navigation/useIsMobile';
import { AppSheet } from '../ui';
import { Capacitor } from '@capacitor/core';
import { openWalletDeepLink } from '../native/walletDeepLink';
import { openWalletAppStore } from '../native/appStoreLinks';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConnect: (wallet: WalletState) => void;
}

const walletButtonClass =
  'w-full flex items-center justify-between p-4 rounded-xl bg-black border border-zinc-800 active:opacity-90 transition-opacity disabled:opacity-50 min-h-[44px]';

const wcConfigured = isWalletConnectConfigured();
const isNative = Capacitor.isNativePlatform();
const platform = Capacitor.getPlatform();

export const WalletConnectModal: React.FC<Props> = ({ isOpen, onClose, onConnect }) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wcUri, setWcUri] = useState<string | null>(null);
  const isMobile = useIsMobile();

  const handleConnect = async (type: 'METAMASK' | 'WALLETCONNECT' | 'COINBASE') => {
    setLoading(type);
    setError(null);
    setWcUri(null);
    try {
      let wallet: WalletState;
      if (type === 'WALLETCONNECT') {
        wallet = await connectWithWalletConnect({
          showQr: !isNative,
          onDisplayUri: (uri) => setWcUri(uri),
        });
      } else if (type === 'METAMASK') {
        if (isNative) {
          wallet = await connectWithWalletConnect({
            showQr: false,
            onDisplayUri: (uri) => openWalletDeepLink('metamask', uri),
          });
        } else {
          wallet = await connectMetamask();
        }
      } else if (type === 'COINBASE') {
        if (isNative) {
          wallet = await connectWithWalletConnect({
            showQr: false,
            onDisplayUri: (uri) => openWalletDeepLink('coinbase', uri),
          });
        } else {
          wallet = await connectCoinbase();
        }
      } else {
        throw new Error('Unknown wallet type');
      }
      onConnect(wallet);
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to connect');
    } finally {
      setLoading(null);
      setWcUri(null);
    }
  };

  const openInWallet = async (target: 'metamask' | 'coinbase' | 'generic') => {
    if (!wcUri) return;
    const { opened, error: openErr } = await openWalletDeepLink(target, wcUri);
    if (!opened && openErr) setError(openErr);
  };

  const showWcNativeChooser = isNative && wcUri && loading === 'WALLETCONNECT';

  const content = (
    <>
      <div className="w-14 h-14 bg-zinc-900 rounded-2xl mx-auto mb-4 flex items-center justify-center border border-zinc-800">
        <svg className="w-7 h-7 text-[#00e599]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      </div>
      <p className="text-sm text-zinc-400 mb-6 text-center">
        {showWcNativeChooser ? 'Open in your wallet app to approve the connection.' : 'Choose a wallet to connect.'}
      </p>

      {showWcNativeChooser ? (
        <div className="space-y-3">
          <button
            onClick={() => openInWallet('metamask')}
            className={`${walletButtonClass} border-[#00e599]/30`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white p-1 shrink-0">
                <img src="https://upload.wikimedia.org/wikipedia/commons/3/36/MetaMask_Fox.svg" alt="MetaMask" className="w-full h-full" />
              </div>
              <span className="font-semibold text-white">Open in MetaMask</span>
            </div>
          </button>
          <button
            onClick={() => openInWallet('coinbase')}
            className={`${walletButtonClass} border-[#0052ff]/30`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#0052ff] p-1 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 32 32" className="w-5 h-5 fill-white">
                  <path d="M16 0c8.837 0 16 7.163 16 16s-7.163 16-16 16S0 24.837 0 16 7.163 0 16 0zm-2.8 9.6a6.4 6.4 0 100 12.8 6.4 6.4 0 000-12.8z" />
                </svg>
              </div>
              <span className="font-semibold text-white">Open in Coinbase Wallet</span>
            </div>
          </button>
          <button
            onClick={() => openInWallet('generic')}
            className={`${walletButtonClass} border-zinc-600`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#3b99fc] p-1.5 flex items-center justify-center shrink-0">
                <svg className="w-full h-full fill-white" viewBox="0 0 24 24">
                  <path d="M5.4 3.7c4.2-3.7 10.7-3.7 14.9 0 .6.5.6 1.4 0 2l-.8.8c-.6.6-1.5.6-2.1 0-2.4-2.1-6.1-2.1-8.5 0-.6.5-1.5.5-2.1 0l-.8-.8c-.5-.6-.5-1.5 0-2zm5.9 14.5c.6-.5 1.5-.5 2.1 0l3.8 3.5c.6.5.6 1.4 0 2-.6.5-1.4.5-2 0l-2.8-2.6-2.8 2.6c-.6.5-1.5.5-2.1 0-.6-.6-.6-1.5 0-2l3.8-3.5zm-11.8-6c.6-.5 1.5-.5 2.1 0 1.2 1.1 2.8 1.7 4.5 1.7s3.3-.6 4.5-1.7c.6-.5 1.5-.5 2.1 0l.8.8c.6.6.6 1.5 0 2.1-2.1 1.9-4.8 2.9-7.5 2.9s-5.3-1-7.5-2.9c-.6-.6-.6-1.5 0-2.1l.9-.8z" />
                </svg>
              </div>
              <span className="font-semibold text-white">Open in any wallet</span>
            </div>
          </button>
          <p className="text-xs text-zinc-500 text-center mt-2">Connecting… Approve in your wallet.</p>
          <p className="text-xs text-zinc-500 text-center mt-1">
            No wallet?{' '}
            <button type="button" onClick={() => openWalletAppStore('metamask')} className="text-[#00e599] underline">Install MetaMask</button>
            {' '}or{' '}
            <button type="button" onClick={() => openWalletAppStore('coinbase')} className="text-[#0052ff] underline">Coinbase Wallet</button>
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <button onClick={() => handleConnect('METAMASK')} disabled={!!loading} className={`${walletButtonClass} border-[#00e599]/30`}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white p-1 shrink-0">
                <img src="https://upload.wikimedia.org/wikipedia/commons/3/36/MetaMask_Fox.svg" alt="MetaMask" className="w-full h-full" />
              </div>
              <span className="font-semibold text-white">MetaMask</span>
            </div>
            {loading === 'METAMASK' && <div className="w-5 h-5 border-2 border-[#00e599] border-t-transparent rounded-full animate-spin shrink-0" />}
          </button>
          {isNative && (
            <button type="button" onClick={() => openWalletAppStore('metamask')} className="text-xs text-zinc-500 underline w-full text-center">
              {platform === 'ios' ? 'Install from App Store' : platform === 'android' ? 'Install from Play Store' : 'Install MetaMask'}
            </button>
          )}
          <button onClick={() => handleConnect('COINBASE')} disabled={!!loading} className={`${walletButtonClass} border-[#0052ff]/30`}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#0052ff] p-1 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 32 32" className="w-5 h-5 fill-white">
                  <path d="M16 0c8.837 0 16 7.163 16 16s-7.163 16-16 16S0 24.837 0 16 7.163 0 16 0zm-2.8 9.6a6.4 6.4 0 100 12.8 6.4 6.4 0 000-12.8z" />
                </svg>
              </div>
              <span className="font-semibold text-white">Coinbase Wallet</span>
            </div>
            {loading === 'COINBASE' && <div className="w-5 h-5 border-2 border-[#0052ff] border-t-transparent rounded-full animate-spin shrink-0" />}
          </button>
          {isNative && (
            <button type="button" onClick={() => openWalletAppStore('coinbase')} className="text-xs text-zinc-500 underline w-full text-center">
              {platform === 'ios' ? 'Install from App Store' : platform === 'android' ? 'Install from Play Store' : 'Install Coinbase Wallet'}
            </button>
          )}
          <button
            onClick={() => handleConnect('WALLETCONNECT')}
            disabled={!!loading || !wcConfigured}
            className={`${walletButtonClass} border-[#3b99fc]/30`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#3b99fc] p-1.5 flex items-center justify-center shrink-0">
                <svg className="w-full h-full fill-white" viewBox="0 0 24 24">
                  <path d="M5.4 3.7c4.2-3.7 10.7-3.7 14.9 0 .6.5.6 1.4 0 2l-.8.8c-.6.6-1.5.6-2.1 0-2.4-2.1-6.1-2.1-8.5 0-.6.5-1.5.5-2.1 0l-.8-.8c-.5-.6-.5-1.5 0-2zm5.9 14.5c.6-.5 1.5-.5 2.1 0l3.8 3.5c.6.5.6 1.4 0 2-.6.5-1.4.5-2 0l-2.8-2.6-2.8 2.6c-.6.5-1.5.5-2.1 0-.6-.6-.6-1.5 0-2l3.8-3.5zm-11.8-6c.6-.5 1.5-.5 2.1 0 1.2 1.1 2.8 1.7 4.5 1.7s3.3-.6 4.5-1.7c.6-.5 1.5-.5 2.1 0l.8.8c.6.6.6 1.5 0 2.1-2.1 1.9-4.8 2.9-7.5 2.9s-5.3-1-7.5-2.9c-.6-.6-.6-1.5 0-2.1l.9-.8z" />
                </svg>
              </div>
              <span className="font-semibold text-white">WalletConnect</span>
            </div>
            {loading === 'WALLETCONNECT' && <div className="w-5 h-5 border-2 border-[#3b99fc] border-t-transparent rounded-full animate-spin shrink-0" />}
          </button>
          {!wcConfigured && (
            <div className="rounded-lg bg-amber-950/30 border border-amber-500/40 p-3 mt-2">
              <p className="text-xs font-medium text-amber-200 text-center">WalletConnect not configured</p>
              <p className="text-xs text-amber-200/80 text-center mt-1">Set VITE_WALLETCONNECT_PROJECT_ID to enable QR and mobile wallet connection.</p>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-900/20 border border-red-900/50 rounded-lg text-sm text-red-400">
          {error}
        </div>
      )}
    </>
  );

  if (!isOpen) return null;

  if (isMobile) {
    return (
      <AppSheet isOpen={isOpen} onClose={onClose} title="Connect Wallet">
        {content}
      </AppSheet>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-fade-in">
      <div className="bg-[#0a0a0a] border border-zinc-800 rounded-3xl max-w-sm w-full shadow-[0_0_50px_rgba(0,229,153,0.1)] overflow-hidden relative">
        <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none"></div>
        <button onClick={onClose} className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors z-10" aria-label="Close">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
        <div className="p-8 text-center relative z-0">
          <h2 className="text-xl font-bold text-white mb-2 tracking-tight">Connect Wallet</h2>
          {content}
        </div>
      </div>
    </div>
  );
};