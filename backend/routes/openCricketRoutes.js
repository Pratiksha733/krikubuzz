import { Router } from 'express';
import {
  getOpenCricketCompetitions,
  getOpenCricketMatchById,
  getOpenCricketMatches,
  searchOpenCricket,
} from '../services/openCricketService.js';

const router = Router();

router.get('/matches', async (req, res, next) => {
  try {
    const data = await getOpenCricketMatches(req.query);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

router.get('/matches/:id', async (req, res, next) => {
  try {
    const data = await getOpenCricketMatchById(req.params.id);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

router.get('/competitions', async (req, res, next) => {
  try {
    const data = await getOpenCricketCompetitions(req.query);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.status(400).json({ success: false, message: 'Search query "q" is required.' });
    }
    const data = await searchOpenCricket(q);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

export default router;
