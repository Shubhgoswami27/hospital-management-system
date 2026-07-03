import { Router } from 'express';
import { login, logout, getMe, register } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { roleGuard, ROLES } from '../middleware/roleGuard.js';

const router = Router();

router.post('/login', login);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.post(
  '/register',
  authenticate,
  roleGuard(ROLES.ADMIN),
  register
);

export default router;
