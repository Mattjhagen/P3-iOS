import React, { useCallback, useEffect, useState } from 'react';
import { Button } from './Button';
import { Logo } from './Logo';

export interface OnboardingStep {
  title: string;
  description: string;
  icon?: React.ReactNode;
}

const DEFAULT_STEPS: OnboardingStep[] = [
  {
    title: 'Welcome to P3',
    description: 'Your reputation-based lending and investing dashboard. Borrow, lend, and grow with the community.',
    icon: (
      <div className="w-16 h-16 rounded-2xl bg-[#00e599]/20 border border-[#00e599]/50 flex items-center justify-center">
        <Logo showText={false} />
      </div>
    ),
  },
  {
    title: 'Borrowing',
    description: 'Post a loan request from your dashboard. Your KYC tier sets your limit—complete verification to unlock higher amounts.',
    icon: (
      <div className="w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-2xl">📋</div>
    ),
  },
  {
    title: 'Marketplace & Lending',
    description: 'Fund microloans to build your reputation. Lenders earn and help others while boosting their score.',
    icon: (
      <div className="w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-2xl">🤝</div>
    ),
  },
  {
    title: 'Wallet',
    description: 'Connect your wallet (optional) for on-chain actions. View balances and manage funds from your profile.',
    icon: (
      <div className="w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-2xl">👛</div>
    ),
  },
  {
    title: 'Notifications',
    description: 'Enable push alerts so you never miss loan matches, repayments, or important updates.',
    icon: (
      <div className="w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-2xl">🔔</div>
    ),
  },
  {
    title: 'Profile & Security',
    description: 'Update your info and keep the app secure with PIN or Face ID / Touch ID from your profile.',
    icon: (
      <div className="w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-2xl">🔒</div>
    ),
  },
];

export interface OnboardingTutorialProps {
  steps?: OnboardingStep[];
  onComplete: () => void;
  onSkip?: () => void;
}

export const OnboardingTutorial: React.FC<OnboardingTutorialProps> = ({
  steps = DEFAULT_STEPS,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState(0);
  const total = steps.length;
  const isLast = step === total - 1;

  const handleNext = useCallback(() => {
    if (isLast) {
      onComplete();
    } else {
      setStep((s) => Math.min(s + 1, total - 1));
    }
  }, [isLast, onComplete, total]);

  const handleBack = useCallback(() => {
    setStep((s) => Math.max(0, s - 1));
  }, []);

  const handleSkip = useCallback(() => {
    onComplete();
    onSkip?.();
  }, [onComplete, onSkip]);

  useEffect(() => {
    const root = document.body;
    const prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = prevOverflow;
    };
  }, []);

  const current = steps[step];
  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-[#050505] text-white overflow-hidden"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 min-h-0">
        {current.icon && (
          <div className="mb-6 flex-shrink-0">
            {current.icon}
          </div>
        )}
        <h2 id="onboarding-title" className="text-xl font-bold text-center mb-3">
          {current.title}
        </h2>
        <p className="text-zinc-400 text-sm text-center max-w-[320px] leading-relaxed">
          {current.description}
        </p>
      </div>

      <div className="flex justify-center gap-1.5 mb-6">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all ${
              i === step ? 'w-6 bg-[#00e599]' : 'w-1.5 bg-zinc-700'
            }`}
            aria-hidden
          />
        ))}
      </div>

      <div className="px-6 pb-6 flex flex-col gap-3">
        <Button
          onClick={handleNext}
          className="w-full bg-[#00e599] text-black hover:bg-[#00cc88] py-3"
        >
          {isLast ? 'Get Started' : 'Next'}
        </Button>
        {step > 0 && (
          <Button variant="ghost" onClick={handleBack} className="w-full text-zinc-400">
            Back
          </Button>
        )}
        {onSkip && (
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs text-zinc-500 hover:text-zinc-400 underline py-1"
          >
            Skip tutorial
          </button>
        )}
      </div>
    </div>
  );
};
