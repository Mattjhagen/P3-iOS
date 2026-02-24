import { BrowserProvider, formatEther } from 'ethers';
import { SiweMessage } from 'siwe';
import { WalletState, WalletProvider } from '../types';
import CoinbaseWalletSDK from '@coinbase/wallet-sdk';
import { frontendEnv } from './env';
import { RuntimeConfigService } from './runtimeConfigService';
import { Capacitor } from '@capacitor/core';

// Declare global ethereum property on window
declare global {
  interface Window {
    ethereum?: any;
  }
}

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');
const normalizeBackendBaseUrl = (value: string) =>
  trimTrailingSlash(value).replace(/\/api$/i, '');

const getBackendUrl = () =>
  normalizeBackendBaseUrl(
    RuntimeConfigService.getEffectiveValue('BACKEND_URL', frontendEnv.VITE_BACKEND_URL)
  );

const getStableAppUrl = () => {
  const url = (typeof frontendEnv?.VITE_PUBLIC_APP_URL === 'string' && frontendEnv.VITE_PUBLIC_APP_URL.trim()) || 'https://p3lending.space';
  return url.replace(/\/+$/, '');
};

export const authenticateWithBackend = async (signer: any, address: string, chainId: number) => {
  try {
    const backendUrl = getBackendUrl();

    // 1. Get Nonce from Backend
    const nonceRes = await fetch(`${backendUrl}/api/nonce`);
    const nonce = await nonceRes.text();

    // 2. Create SIWE Message (use stable origin on Capacitor, not capacitor://localhost)
    const origin = getStableAppUrl();
    const domain = (() => {
      try {
        const u = new URL(origin);
        return u.host || 'p3lending.space';
      } catch {
        return 'p3lending.space';
      }
    })();
    const message = new SiweMessage({
      domain,
      address,
      statement: 'Sign in with Ethereum to P3 Lending Protocol',
      uri: origin,
      version: '1',
      chainId,
      nonce,
    });

    const preparedMessage = message.prepareMessage();

    // 3. Ask User to Sign
    const signature = await signer.signMessage(preparedMessage);

    // 4. Send to Backend for Verification
    const verifyRes = await fetch(`${backendUrl}/api/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: preparedMessage, signature }),
    });

    const data = await verifyRes.json();
    if (!data.ok) throw new Error('Backend verification failed');

    // 5. Store JWT
    localStorage.setItem('p3_jwt', data.token);
    return true;

  } catch (error) {
    console.error("SIWE Error (Non-blocking):", error);
    return false; // Allow connection even if SIWE fails for demo purposes
  }
};

export const connectMetamask = async (): Promise<WalletState> => {
  if (!window.ethereum) throw new Error("MetaMask is not installed!");

  try {
    const provider = new BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    const network = await provider.getNetwork();
    const balance = await provider.getBalance(address);

    // Perform SIWE Authentication
    await authenticateWithBackend(signer, address, Number(network.chainId));

    return {
      isConnected: true,
      address,
      provider: 'METAMASK',
      chainId: Number(network.chainId),
      balance: parseFloat(formatEther(balance)).toFixed(4)
    };
  } catch (error) {
    console.error("MetaMask Connection Error:", error);
    throw error;
  }
};

export const connectCoinbase = async (): Promise<WalletState> => {
  try {
    const APP_NAME = 'P3 Lending';
    const APP_LOGO_URL = getStableAppUrl() + '/logo.svg';
    const DEFAULT_ETH_JSONRPC_URL = 'https://mainnet.infura.io/v3/6b945ed6e0494a1c9ce16b118cd60aac'; 
    const DEFAULT_CHAIN_ID = 1;

    // Initialize Coinbase Wallet SDK
    const coinbaseWallet = new CoinbaseWalletSDK({
      appName: APP_NAME,
      appLogoUrl: APP_LOGO_URL,
      darkMode: true
    });

    // Initialize a Web3 Provider object
    const ethereum = coinbaseWallet.makeWeb3Provider(DEFAULT_ETH_JSONRPC_URL, DEFAULT_CHAIN_ID);

    // Initialize Ethers Provider
    const provider = new BrowserProvider(ethereum);

    // Request accounts (This triggers the QR Code popup if extension is missing)
    const accounts = await provider.send("eth_requestAccounts", []);
    const address = accounts[0];
    const signer = await provider.getSigner();
    const network = await provider.getNetwork();
    const balance = await provider.getBalance(address);

    // Perform SIWE Authentication
    await authenticateWithBackend(signer, address, Number(network.chainId));

    return {
      isConnected: true,
      address,
      provider: 'COINBASE',
      chainId: Number(network.chainId),
      balance: parseFloat(formatEther(balance)).toFixed(4)
    };
  } catch (error) {
    console.error("Coinbase Connection Error:", error);
    throw error;
  }
};

const WALLETCONNECT_CONFIGURED =
  typeof frontendEnv.VITE_WALLETCONNECT_PROJECT_ID === 'string' &&
  frontendEnv.VITE_WALLETCONNECT_PROJECT_ID.trim().length > 0;

export function isWalletConnectConfigured(): boolean {
  return WALLETCONNECT_CONFIGURED;
}

export interface ConnectWalletConnectOptions {
  /** Called when the WC URI is ready (e.g. to show "Open in MetaMask" / "Open in Coinbase" on native). */
  onDisplayUri?: (uri: string) => void;
}

export const connectWalletConnect = async (
  options: ConnectWalletConnectOptions = {}
): Promise<WalletState> => {
  const projectId = typeof frontendEnv.VITE_WALLETCONNECT_PROJECT_ID === 'string'
    ? frontendEnv.VITE_WALLETCONNECT_PROJECT_ID.trim()
    : '';
  if (!projectId) {
    throw new Error(
      'WalletConnect is not configured. Set VITE_WALLETCONNECT_PROJECT_ID in your environment (get a project ID from WalletConnect Cloud).'
    );
  }

  /** WalletConnect metadata URL must be https://p3lending.space (never capacitor://localhost). */
  const metadataUrl = 'https://p3lending.space';
  const metadata = {
    name: 'P3 Lending',
    description: 'P3 Lending Protocol',
    url: metadataUrl,
    icons: [`${metadataUrl}/logo.svg`],
  };

  const isNative = Capacitor.getPlatform() !== 'web';
  /** Desktop: QR modal. Mobile: deep link / App Store fallback (no QR). */
  const showQrModal = !isNative;

  const { EthereumProvider } = await import('@walletconnect/ethereum-provider');
  const provider = await EthereumProvider.init({
    projectId,
    chains: [1],
    optionalChains: [1, 10, 42161],
    showQrModal,
    metadata,
    rpcMap: {
      1: 'https://mainnet.infura.io/v3/6b945ed6e0494a1c9ce16b118cd60aac',
    },
  });

  return new Promise<WalletState>((resolve, reject) => {
    const onDisplayUri = options.onDisplayUri;
    provider.on('display_uri', (uri: string) => {
      onDisplayUri?.(uri);
    });

    provider
      .connect()
      .then(() => {
        const ethersProvider = new BrowserProvider(provider as any);
        return ethersProvider.getSigner().then((signer) => ({ signer, ethersProvider }));
      })
      .then(async ({ signer, ethersProvider }) => {
        const address = await signer.getAddress();
        const network = await ethersProvider.getNetwork();
        const balance = await ethersProvider.getBalance(address);
        await authenticateWithBackend(signer, address, Number(network.chainId));
        return {
          isConnected: true,
          address,
          provider: 'WALLETCONNECT' as WalletProvider,
          chainId: Number(network.chainId),
          balance: parseFloat(formatEther(balance)).toFixed(4),
        };
      })
      .then(resolve)
      .catch((err) => {
        console.error('WalletConnect connection error:', err);
        reject(err?.message ? new Error(String(err.message)) : err);
      });
  });
};

export const shortenAddress = (address: string) => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};
