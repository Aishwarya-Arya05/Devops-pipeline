const express = require('express');
const { register, login, getProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');

const router = express.Router();

// Public routes
router.post(
  '/register',
  validateBody(['name', 'email', 'password']),
  register
);

router.post(
  '/login',
  validateBody(['email', 'password']),
  login
);

// Protected routes
router.get('/profile', protect, getProfile);

module.exports = router;
