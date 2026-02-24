import { Router } from 'express';
import { PaymentController } from '../controllers/paymentController';
import { publicApiLimiter, createRateLimiter } from '../middleware/rateLimiter';
import { requireAuth } from '../middleware/auth';

const router = Router();

// PaymentIntent for in-page Apple Pay / Card (auth required)
router.post('/create-intent', requireAuth, createRateLimiter(20, 60), PaymentController.createPaymentIntent);
router.post('/confirm', requireAuth, createRateLimiter(30, 60), PaymentController.confirmPayment);

// Create Checkout Session
router.post('/deposit/create', publicApiLimiter, PaymentController.createCheckoutSession);
router.post('/create-checkout-session', publicApiLimiter, PaymentController.createCheckoutSession);
router.post('/donations/create-checkout-session', publicApiLimiter, PaymentController.createDonationCheckoutSession);
router.get('/services/catalog', publicApiLimiter, PaymentController.getServiceCatalog);
router.post('/services/tax-quote', publicApiLimiter, PaymentController.createServiceTaxQuote);
router.post('/services/create-checkout-session', publicApiLimiter, PaymentController.createServiceCheckoutSession);

export default router;
