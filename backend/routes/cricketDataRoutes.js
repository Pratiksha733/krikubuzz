import { Router } from 'express';
import {
  getBallByBall,
  getCurrentMatches,
  getECricScore,
} from '../services/cricketDataService.js';

const router = Router();

router.get('/current-matches', async (req, res, next) => {
  try {
    const offset = Number(req.query.offset || 0);
    const data = await getCurrentMatches(offset);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

router.get('/ecricscore', async (req, res, next) => {
  try {
    const data = await getECricScore();
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

router.get('/ball-by-ball/:id', async (req, res, next) => {
  try {
    const data = await getBallByBall(req.params.id);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

export default router;
