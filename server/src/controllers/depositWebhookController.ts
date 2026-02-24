import { NextFunction, Request, Response } from 'express';
import { DepositWebhookService } from '../services/depositWebhookService';
import logger from '../utils/logger';

export const DepositWebhookController = {
  handleDepositWebhook: async (req: Request, res: Response, next: NextFunction) => {
    const provider = (req.params?.provider || '').trim().toLowerCase();
    if (!provider) {
      return res.status(400).json({ success: false, error: 'Provider is required.' });
    }
    const rawBody = req.body;
    if (!Buffer.isBuffer(rawBody)) {
      return res.status(400).json({ success: false, error: 'Invalid body.' });
    }
    const signatureHeader = req.header('x-deposit-signature') ?? req.header('x-webhook-signature');
    try {
      await DepositWebhookService.processDepositWebhook(provider, rawBody, signatureHeader);
      return res.status(200).json({ received: true });
    } catch (error: any) {
      logger.warn({ provider, error: error.message }, 'Deposit webhook processing failed');
      return next(error);
    }
  },
};
