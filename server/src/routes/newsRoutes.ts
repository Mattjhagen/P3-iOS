import { Router } from 'express';
import { NewsController } from '../controllers/newsController';
import { createRateLimiter } from '../middleware/rateLimiter';

const router = Router();
const rssLimiter = createRateLimiter(30, 1); // 30 req per minute

router.get('/rss', rssLimiter, NewsController.getRss);

export default router;
