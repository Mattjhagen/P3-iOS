import React, { useCallback, useEffect, useState } from 'react';
import { Button } from './Button';
import { Logo } from './Logo';
import {
  getLockState,
  setPin,
  verifyPin,
  enableBiometrics,
  biometricUnlock,
  isBiometricAvailable,
  forgetPinAndLockState,
} from '../services/appLock';

const PIN_LENGTH = 6;
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

export interface AppLockGateProps {
  onUnlock: () => void;
  onForgotPin: () => void;
}

export const AppLockGate: React.FC<AppLockGateProps> = ({ onUnlock, onForgotPin }) => {
  const [mode, setMode] = useState<'loading' | 'setup' | 'setup_confirm' | 'unlock'>('loading');
  const [pin, setPinInput] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);

  const loadState = useCallback(async () => {
    setError('');
    const state = await getLockState();
    const available = await isBiometricAvailable();
    setBiometricAvailable(available);
    setBiometricsEnabled(state.biometricsEnabled);
    if (state.enabled) {
      setMode('unlock');
      setPinInput('');
    } else {
      setMode('setup');
      setPinInput('');
      setConfirmPin('');
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  useEffect(() => {
    if (mode !== 'unlock' || !biometricsEnabled) return;
    let cancelled = false;
    (async () => {
      const ok = await biometricUnlock();
      if (!cancelled && ok) onUnlock();
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, biometricsEnabled, onUnlock]);

  const handleDigit = useCallback(
    (d: string) => {
      setError('');
      if (d === '⌫') {
        if (mode === 'setup' || mode === 'unlock') {
          setPinInput((p) => p.slice(0, -1));
        } else {
          setConfirmPin((c) => c.slice(0, -1));
        }
        return;
      }
      if (d === '') return;
      if (mode === 'setup') {
        const next = pin + d;
        if (next.length <= PIN_LENGTH) setPinInput(next);
      } else if (mode === 'setup_confirm') {
        const next = confirmPin + d;
        if (next.length <= PIN_LENGTH) setConfirmPin(next);
      } else {
        const next = pin + d;
        if (next.length <= PIN_LENGTH) setPinInput(next);
      }
    },
    [mode, pin, confirmPin]
  );

  const handleSetupComplete = useCallback(async () => {
    if (pin.length !== PIN_LENGTH) {
      setError('Enter 6 digits');
      return;
    }
    setMode('setup_confirm');
    setConfirmPin('');
    setError('');
  }, [pin]);

  const handleSetupConfirm = useCallback(async () => {
    if (confirmPin.length !== PIN_LENGTH) {
      setError('Enter 6 digits to confirm');
      return;
    }
    if (pin !== confirmPin) {
      setError('PINs do not match');
      setConfirmPin('');
      return;
    }
    setError('');
    const ok = await setPin(pin);
    if (!ok) {
      setError('Could not save PIN');
      return;
    }
    setPinInput('');
    setConfirmPin('');
    if (biometricAvailable && biometricsEnabled) {
      await enableBiometrics();
    }
    onUnlock();
  }, [pin, confirmPin, biometricAvailable, biometricsEnabled, onUnlock]);

  const handleUnlock = useCallback(async () => {
    if (pin.length !== PIN_LENGTH) {
      setError('Enter 6 digits');
      return;
    }
    setError('');
    const ok = await verifyPin(pin);
    if (ok) {
      setPinInput('');
      onUnlock();
    } else {
      setError('Wrong PIN');
      setPinInput('');
    }
  }, [pin, onUnlock]);

  const handleForgotPin = useCallback(async () => {
    await forgetPinAndLockState();
    onForgotPin();
  }, [onForgotPin]);

  const isSetup = mode === 'setup' || mode === 'setup_confirm';
  const currentValue = isSetup ? (mode === 'setup' ? pin : confirmPin) : pin;
  const canSubmit =
    mode === 'setup'
      ? pin.length === PIN_LENGTH
      : mode === 'setup_confirm'
        ? confirmPin.length === PIN_LENGTH
        : pin.length === PIN_LENGTH;

  if (mode === 'loading') {
    return (
      <div className="min-h-[100dvh] bg-[#050505] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-2 border-[#00e599] border-t-transparent rounded-full animate-spin" />
        <p className="text-zinc-500 text-sm mt-4">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#050505] flex flex-col items-center justify-center p-4 overflow-hidden">
      <div className="absolute inset-0 bg-grid-pattern pointer-events-none opacity-20" />
      <div className="relative z-10 w-full max-w-[320px] flex flex-col items-center">
        <Logo showText={false} />
        <h1 className="text-xl font-bold text-white mt-4">
          {isSetup ? (mode === 'setup' ? 'Create PIN' : 'Confirm PIN') : 'Enter PIN'}
        </h1>
        <p className="text-zinc-500 text-sm mt-1 text-center">
          {isSetup ? '6-digit PIN to lock the app' : 'Unlock to continue'}
        </p>

        <div className="flex gap-2 mt-6 mb-2">
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <div
              key={i}
              className="w-10 h-12 rounded-lg border-2 border-zinc-700 bg-zinc-900 flex items-center justify-center"
            >
              <span className="text-white text-lg font-mono">
                {currentValue.length > i ? '•' : ''}
              </span>
            </div>
          ))}
        </div>
        {error ? <p className="text-red-400 text-sm mb-2">{error}</p> : null}

        <div className="grid grid-cols-3 gap-2 w-full max-w-[260px] mt-4">
          {DIGITS.map((d, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-14 rounded-xl bg-zinc-800 border border-zinc-700 text-white text-xl font-mono hover:bg-zinc-700 active:scale-95 transition-all disabled:opacity-50"
              disabled={d === ''}
            >
              {d || ''}
            </button>
          ))}
        </div>

        {mode === 'setup' && (
          <Button
            className="w-full mt-6 bg-[#00e599] text-black"
            onClick={handleSetupComplete}
            disabled={!canSubmit}
          >
            Next
          </Button>
        )}
        {mode === 'setup_confirm' && (
          <Button
            className="w-full mt-6 bg-[#00e599] text-black"
            onClick={handleSetupConfirm}
            disabled={!canSubmit}
          >
            Create PIN
          </Button>
        )}
        {mode === 'unlock' && (
          <>
            <Button
              className="w-full mt-6 bg-[#00e599] text-black"
              onClick={handleUnlock}
              disabled={!canSubmit}
            >
              Unlock
            </Button>
            {biometricsEnabled && (
              <Button
                variant="outline"
                className="w-full mt-3"
                onClick={async () => {
                  const ok = await biometricUnlock();
                  if (ok) onUnlock();
                  else setError('Biometrics failed or cancelled');
                }}
              >
                Face ID / Touch ID
              </Button>
            )}
          </>
        )}

        {mode === 'setup' && biometricAvailable && (
          <label className="flex items-center gap-2 mt-4 text-zinc-400 text-sm">
            <input
              type="checkbox"
              checked={biometricsEnabled}
              onChange={(e) => setBiometricsEnabled(e.target.checked)}
              className="rounded border-zinc-600"
            />
            Enable Face ID / Touch ID
          </label>
        )}

        {mode === 'unlock' && (
          <button
            type="button"
            onClick={handleForgotPin}
            className="mt-6 text-xs text-zinc-500 hover:text-red-400 underline"
          >
            Forgot PIN? Sign out
          </button>
        )}
      </div>
    </div>
  );
};
