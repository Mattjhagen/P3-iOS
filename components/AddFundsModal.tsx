import React, { useState, useCallback, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  PaymentRequestButtonElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { PaymentService } from '../services/paymentService';
import { frontendEnv } from '../services/env';
import { Button } from './Button';

const stripePublishableKey = (frontendEnv as any).VITE_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

interface AddFundsModalProps {
  initialAmountUsd: number;
  onClose: () => void;
  onSuccess: () => void;
}

function AddFundsForm({
  clientSecret,
  paymentIntentId,
  amountUsd,
  onSuccess,
  onClose,
}: {
  clientSecret: string;
  paymentIntentId: string;
  amountUsd: number;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [paymentRequest, setPaymentRequest] = useState<any>(null);
  const [applePayAvailable, setApplePayAvailable] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!stripe || !clientSecret) return;
    const pr = stripe.paymentRequest({
      country: 'US',
      currency: 'usd',
      total: { label: 'P3 Deposit', amount: Math.round(amountUsd * 100) },
      requestPayerName: true,
    });
    pr.canMakePayment().then((res: any) => {
      setApplePayAvailable(Boolean(res?.applePay));
    });
    setPaymentRequest(pr);
  }, [stripe, clientSecret, amountUsd]);

  const confirmPayment = useCallback(async (paymentMethodId?: string) => {
    if (!stripe || !clientSecret) return;
    setError('');
    setProcessing(true);
    try {
      const opts: any = paymentMethodId
        ? { payment_method: paymentMethodId }
        : { payment_method: { card: elements?.getElement(CardElement) } };
      const { error: confirmError } = await stripe.confirmCardPayment(clientSecret, opts);
      if (confirmError) {
        setError(confirmError.message || 'Payment failed.');
        return;
      }
      await PaymentService.confirmPayment(paymentIntentId);
      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Could not confirm payment.');
    } finally {
      setProcessing(false);
    }
  }, [stripe, clientSecret, paymentIntentId, elements, onSuccess, onClose]);

  useEffect(() => {
    if (!paymentRequest || !stripe || !clientSecret) return;
    paymentRequest.on('paymentmethod', async (ev: any) => {
      try {
        const { error: confirmError } = await stripe.confirmCardPayment(clientSecret, {
          payment_method: ev.paymentMethod.id,
        });
        if (confirmError) {
          ev.complete('fail');
          setError(confirmError.message || 'Payment failed.');
          return;
        }
        await PaymentService.confirmPayment(paymentIntentId);
        ev.complete('success');
        onSuccess();
        onClose();
      } catch (e: any) {
        ev.complete('fail');
        setError(e?.message || 'Could not confirm payment.');
      }
    });
  }, [paymentRequest, stripe, clientSecret, paymentIntentId, onSuccess, onClose]);

  const handleCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await confirmPayment();
  };

  if (!stripe || !elements) {
    return (
      <div className="p-6 text-center text-zinc-400">Loading Stripe…</div>
    );
  }

  return (
    <form onSubmit={handleCardSubmit} className="space-y-4">
      {error && (
        <p className="text-sm text-red-400 rounded-lg bg-red-950/20 border border-red-500/30 p-2">
          {error}
        </p>
      )}
      {applePayAvailable && paymentRequest && (
        <div className="flex justify-center">
          <PaymentRequestButtonElement options={{ paymentRequest }} />
        </div>
      )}
      {!applePayAvailable && (
        <div className="rounded-xl border border-zinc-700 bg-zinc-900/50 p-4">
          <label className="block text-xs text-zinc-500 uppercase tracking-wider font-bold mb-2">
            Card
          </label>
          <div className="min-h-[40px] bg-black border border-zinc-700 rounded-lg p-2 text-white">
            <CardElement
              options={{
                style: {
                  base: { color: '#fff', fontSize: '16px' },
                  invalid: { color: '#f87171' },
                },
              }}
              onChange={(e) => setCardComplete(e.complete)}
            />
          </div>
        </div>
      )}
      {!applePayAvailable && (
        <div className="flex gap-3 justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={processing} disabled={processing}>
            Pay ${amountUsd.toFixed(2)}
          </Button>
        </div>
      )}
    </form>
  );
}

export const AddFundsModal: React.FC<AddFundsModalProps> = ({
  initialAmountUsd,
  onClose,
  onSuccess,
}) => {
  const [amountUsd, setAmountUsd] = useState(initialAmountUsd);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const amountCents = Math.round(amountUsd * 100);

  const startPayment = async () => {
    if (amountCents < 100) {
      setError('Minimum amount is $1.');
      return;
    }
    if (amountCents > 10000000) {
      setError('Maximum amount is $100,000.');
      return;
    }
    if (!stripePromise) {
      setError('Stripe is not configured. Use the link below to pay via Checkout instead.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { clientSecret: secret, paymentIntentId: id } =
        await PaymentService.createPaymentIntent(amountCents, 'usd');
      setClientSecret(secret);
      setPaymentIntentId(id);
    } catch (e: any) {
      setError(e?.message || 'Failed to start payment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="glass-panel rounded-2xl border border-zinc-800 w-full max-w-md shadow-xl animate-fade-in">
        <div className="flex justify-between items-center border-b border-zinc-800 p-4">
          <h3 className="text-lg font-bold text-white">Add Funds</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white transition-colors p-1"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6">
          {!clientSecret ? (
            <>
              <label className="block text-xs text-zinc-500 uppercase tracking-wider font-bold mb-2">
                Amount (USD)
              </label>
              <div className="flex gap-3 items-center mb-4">
                <input
                  type="number"
                  min={1}
                  max={100000}
                  step={1}
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(Number(e.target.value))}
                  className="flex-1 bg-black border border-zinc-800 rounded-xl p-3 text-white focus:border-[#00e599] outline-none"
                />
              </div>
              {error && (
                <p className="text-sm text-red-400 mb-3">{error}</p>
              )}
              <div className="flex gap-3 justify-end">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={startPayment}
                  isLoading={loading}
                  disabled={loading}
                >
                  Continue
                </Button>
              </div>
              {!stripePromise && (
                <p className="text-xs text-zinc-500 mt-3">
                  Set VITE_STRIPE_PUBLISHABLE_KEY to enable Apple Pay and card here. You can still pay via Checkout redirect.
                </p>
              )}
            </>
          ) : (
            <Elements stripe={stripePromise!}>
              <AddFundsForm
                clientSecret={clientSecret}
                paymentIntentId={paymentIntentId!}
                amountUsd={amountUsd}
                onSuccess={onSuccess}
                onClose={onClose}
              />
            </Elements>
          )}
        </div>
      </div>
    </div>
  );
};
