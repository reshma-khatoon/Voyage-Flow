const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const { getCurrentUser, updateProfile, getUserDashboard } = require('../controllers/userController');
const router = express.Router();

router.use(protect);
router.get('/me', getCurrentUser);
router.put('/profile', updateProfile);
router.get('/dashboard', getUserDashboard);

module.exports = router;
