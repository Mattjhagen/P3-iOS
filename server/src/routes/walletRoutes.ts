import { Router } from 'express';
import { WalletController } from '../controllers/walletController';
import { requireAuth } from '../middleware/auth';
import { createRateLimiter } from '../middleware/rateLimiter';

const router = Router();
router.get(
  '/deposit-transactions',
  requireAuth,
  createRateLimiter(60, 60),
  WalletController.listDepositTransactions
);
router.post(
  '/deposit-address',
  requireAuth,
  createRateLimiter(30, 60),
  WalletController.getOrCreateDepositAddress
);

export default router;
