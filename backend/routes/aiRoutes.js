import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  analyzeCricketEntity,
  cricketChat,
  liveMatchAnalysis,
} from '../controllers/aiController.js';
import { searchOpenCricket } from '../services/openCricketService.js';

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many AI requests. Please wait a moment and try again.',
  },
});

router.post('/chat', aiLimiter, cricketChat);
router.post('/live-analysis', aiLimiter, liveMatchAnalysis);
router.post('/analyze', aiLimiter, analyzeCricketEntity);
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.status(400).json({ success: false, message: 'Query "q" is required.' });
    const data = await searchOpenCricket(q);
    res.status(200).json({ source: 'opencricket_search', results: data });
  } catch (error) {
    next(error);
  }
});

export default router;
