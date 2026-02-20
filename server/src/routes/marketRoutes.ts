import { Router } from 'express';
import { MarketController } from '../controllers/marketController';
import { marketQuotesLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/quotes', marketQuotesLimiter, MarketController.getQuotes);

export default router;
