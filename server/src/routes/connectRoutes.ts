import { Router } from 'express';
import { ConnectController } from '../controllers/connectController';
import { requireAuth } from '../middleware/auth';
import { createRateLimiter } from '../middleware/rateLimiter';

const router = Router();
const payoutLimiter = createRateLimiter(10, 15); // 10 payouts per 15 min

router.post('/create-account-link', requireAuth, ConnectController.createAccountLink);
router.get('/status', requireAuth, ConnectController.getStatus);
router.post('/payouts/create', requireAuth, payoutLimiter, ConnectController.createPayout);

export default router;
