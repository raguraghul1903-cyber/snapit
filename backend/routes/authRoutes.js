const express = require('express');
const {
  register,
  login,
  getMe,
  updateGoals,
  updateSettings,
  resetDemoData,
} = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/goals', protect, updateGoals);
router.put('/settings', protect, updateSettings);
router.post('/reset', protect, resetDemoData);

module.exports = router;
