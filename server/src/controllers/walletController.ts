import { NextFunction, Request, Response } from 'express';
import { WalletDepositService } from '../services/walletDepositService';

export const WalletController = {
  listDepositTransactions: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }
      const status = typeof req.query?.status === 'string' ? req.query.status : undefined;
      const limit = typeof req.query?.limit === 'string' ? parseInt(req.query.limit, 10) : 50;
      const list = await WalletDepositService.listDepositTransactions(userId, { status, limit });
      return res.status(200).json({ success: true, data: list });
    } catch (error: any) {
      next(error);
    }
  },

  getOrCreateDepositAddress: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }
      const chain = typeof req.body?.chain === 'string' ? req.body.chain.trim() : '';
      const asset = typeof req.body?.asset === 'string' ? req.body.asset.trim() : '';
      if (!chain || !asset) {
        return res.status(400).json({ success: false, error: 'chain and asset are required.' });
      }
      const result = await WalletDepositService.getOrCreateDepositAddress(userId, chain, asset);
      return res.status(200).json({ success: true, data: result });
    } catch (error: any) {
      next(error);
    }
  },
};
