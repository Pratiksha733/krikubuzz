import { Router } from 'express';
import { getMatchBalls, getMatchById, getMatches, recordBall } from '../controllers/matchController.js';
import { getChatHistory, postChatMessage } from '../controllers/chatController.js';
import { askMatchQuestion } from '../controllers/aiController.js';
import {
  getMatchLeaderboard,
  getMyPredictions,
  submitPrediction,
} from '../controllers/predictionController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { matchBallsValidation } from '../validators/matchValidators.js';
import { handleValidationErrors } from '../validators/authValidators.js';

const router = Router();

router.get('/', getMatches);
router.get('/:id', getMatchById);
router.get('/:id/balls', matchBallsValidation, handleValidationErrors, getMatchBalls);
router.post('/:id/balls', authenticate, authorizeRoles('admin'), recordBall);
router.post('/:id/simulate', authenticate, authorizeRoles('admin'), recordBall);

// Fan Chat
router.get('/:id/chat', getChatHistory);
router.post('/:id/chat', authenticate, postChatMessage);

// Ask the Match AI
router.post('/:id/ask', askMatchQuestion);

// Predictions & Leaderboard
router.post('/:id/predictions', authenticate, submitPrediction);
router.get('/:id/predictions/me', authenticate, getMyPredictions);
router.get('/:id/leaderboard', getMatchLeaderboard);

export default router;
