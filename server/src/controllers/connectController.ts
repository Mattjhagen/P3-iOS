import { NextFunction, Request, Response } from 'express';
import Stripe from 'stripe';
import { config } from '../config/config';
import logger from '../utils/logger';
import { UserDataService } from '../services/userDataService';
import { WithdrawalService } from '../services/withdrawalService';
import { ComplianceService } from '../services/complianceService';

let stripeClient: Stripe | null = null;

const getStripeClient = (): Stripe | null => {
  if (!config.stripe.secretKey) return null;
  if (!stripeClient) {
    stripeClient = new Stripe(config.stripe.secretKey, {
      apiVersion: '2023-10-16' as any,
    });
  }
  return stripeClient;
};

const DEFAULT_FRONTEND_URL = 'https://p3lending.space';

const getReturnUrl = (path: string) => {
  const base = (config.frontendUrl || DEFAULT_FRONTEND_URL).replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
};

export const ConnectController = {
  /**
   * Create Stripe Connect account link for onboarding. Auth required.
   * If user has no stripe_account_id, creates Express account and stores id, then returns account link URL.
   */
  createAccountLink: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }
      const stripe = getStripeClient();
      if (!stripe) {
        return res.status(503).json({ success: false, error: 'Stripe is not configured.' });
      }
      if (!config.stripe.payoutsEnabled) {
        return res.status(503).json({ success: false, error: 'Stripe payouts are disabled.' });
      }
      const profile = await UserDataService.getProfile(userId);
      let accountId = (profile as any).stripe_account_id as string | undefined;
      if (!accountId || !String(accountId).trim()) {
        const account = await stripe.accounts.create({
          type: 'express',
          email: (profile.email || '').trim() || undefined,
          metadata: { userId },
        });
        accountId = account.id;
        await UserDataService.updateProfile(userId, (p) => ({
          ...p,
          stripe_account_id: accountId,
          stripe_onboarded: false,
        }));
        logger.info({ userId, accountId }, 'Stripe Connect account created');
      }
      const link = await stripe.accountLinks.create({
        account: accountId,
        refresh_url: getReturnUrl('/profile?connect=refresh'),
        return_url: getReturnUrl('/profile?connect=return'),
        type: 'account_onboarding',
      });
      return res.status(200).json({
        success: true,
        data: { url: link.url, accountId },
      });
    } catch (error: any) {
      logger.error({ error: error.message }, 'Connect createAccountLink failed');
      next(error);
    }
  },

  /**
   * Get Connect status for the current user. Auth required.
   */
  getStatus: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }
      const profile = await UserDataService.getProfile(userId);
      const accountId = (profile as any).stripe_account_id as string | undefined;
      if (!accountId || !String(accountId).trim()) {
        return res.status(200).json({
          success: true,
          data: { stripe_account_id: null, stripe_onboarded: false },
        });
      }
      const stripe = getStripeClient();
      let stripe_onboarded = Boolean((profile as any).stripe_onboarded);
      if (stripe) {
        try {
          const account = await stripe.accounts.retrieve(accountId);
          const detailsSubmitted = account.details_submitted === true;
          const chargesEnabled = account.charges_enabled === true;
          stripe_onboarded = detailsSubmitted && chargesEnabled;
          await UserDataService.updateProfile(userId, (p) => ({
            ...p,
            stripe_account_id: accountId,
            stripe_onboarded,
          }));
        } catch (e) {
          logger.warn({ accountId, error: (e as any)?.message }, 'Stripe account retrieve failed');
        }
      }
      return res.status(200).json({
        success: true,
        data: { stripe_account_id: accountId, stripe_onboarded },
      });
    } catch (error: any) {
      next(error);
    }
  },

  /**
   * Create a payout to the user's connected Stripe account. Auth required.
   * Enforces balance >= amount, rate limited, logged.
   */
  createPayout: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }
      const amountUsd = Number(req.body?.amountUsd);
      if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
        return res.status(400).json({ success: false, error: 'amountUsd must be a positive number.' });
      }
      await ComplianceService.requireFeatureApproval(userId, 'WITHDRAW_FUNDS');
      const profile = await UserDataService.getProfile(userId);
      const accountId = (profile as any).stripe_account_id as string | undefined;
      if (!accountId || !String(accountId).trim()) {
        return res.status(400).json({
          success: false,
          error: 'Stripe Connect account not linked. Complete onboarding first.',
        });
      }
      const stripe = getStripeClient();
      if (!stripe) {
        return res.status(503).json({ success: false, error: 'Stripe is not configured.' });
      }
      if (!config.stripe.payoutsEnabled) {
        return res.status(503).json({ success: false, error: 'Payouts are disabled.' });
      }
      logger.info({ userId, amountUsd, destination: accountId }, 'Payout requested');
      const result = await WithdrawalService.requestWithdrawal({
        userId,
        method: 'STRIPE',
        amountUsd,
        destination: accountId,
      });
      return res.status(200).json({ success: true, data: result });
    } catch (error: any) {
      logger.warn({ userId: req.auth?.userId, error: error.message }, 'Payout request failed');
      next(error);
    }
  },
};
