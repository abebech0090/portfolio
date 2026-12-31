import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { postContactMessage } from '../controllers/contactController.js';

const router = Router();
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: { code: 'RATE_LIMITED', message: 'Too many messages were submitted. Please try again later.' },
  },
});

router.post('/', contactLimiter, postContactMessage);

export default router;
