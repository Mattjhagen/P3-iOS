import React, { createContext, useContext, useMemo } from 'react';
import { useAccount, useBalance } from 'wagmi';
import { useWeb3Modal } from '@web3modal/wagmi/react';
import type { WalletState, WalletProvider } from '../types';
import { formatEther } from 'viem';

type WalletContextValue = {
  wallet: WalletState;
  openConnectModal: () => void;
};

const WalletContext = createContext<WalletContextValue | null>(null);

function connectorToProvider(name: string | undefined): WalletProvider {
  if (!name) return null;
  const n = name.toLowerCase();
  if (n.includes('metamask')) return 'METAMASK';
  if (n.includes('coinbase')) return 'COINBASE';
  if (n.includes('walletconnect') || n.includes('wc')) return 'WALLETCONNECT';
  return null;
}

const defaultWallet: WalletState = {
  isConnected: false,
  address: null,
  provider: null,
  chainId: null,
  balance: '0',
};

/**
 * Must be rendered inside WagmiProvider. Provides wallet state from wagmi + openConnectModal from Web3Modal.
 */
export function WalletStateBridge({ children }: { children: React.ReactNode }) {
  const { address, chainId, connector, isConnected } = useAccount();
  const { data: balanceData } = useBalance({ address: address ?? undefined });
  const { open } = useWeb3Modal();

  const wallet: WalletState = useMemo(() => {
    if (!isConnected || !address) return defaultWallet;
    const balance = balanceData?.value
      ? parseFloat(formatEther(balanceData.value)).toFixed(4)
      : '0';
    return {
      isConnected: true,
      address,
      provider: connectorToProvider(connector?.name),
      chainId: chainId ?? null,
      balance,
    };
  }, [isConnected, address, chainId, connector?.name, balanceData?.value]);

  const openConnectModal = useMemo(() => () => open(), [open]);

  const value = useMemo<WalletContextValue>(
    () => ({ wallet, openConnectModal }),
    [wallet, openConnectModal]
  );

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWalletContext(): WalletContextValue | null {
  return useContext(WalletContext);
}
