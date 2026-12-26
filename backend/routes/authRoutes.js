import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getMe, login, signup } from '../controllers/authController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import {
  handleValidationErrors,
  loginValidation,
  signupValidation,
} from '../validators/authValidators.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});

router.post('/signup', authLimiter, signupValidation, handleValidationErrors, signup);
router.post('/login', authLimiter, loginValidation, handleValidationErrors, login);
router.get('/me', authenticate, getMe);
router.get('/admin-check', authenticate, authorizeRoles('admin'), (req, res) => {
  res.status(200).json({ success: true, message: 'Admin access verified.', user: req.user });
});

export default router;
