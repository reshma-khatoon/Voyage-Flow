const express = require('express');
const { protect, authorize } = require('../middlewares/authMiddleware');
const {
  getActivities,
  getActivityById,
  createActivity,
  updateActivity,
  deleteActivity
} = require('../controllers/activityController');

const router = express.Router();

router.get('/', getActivities);
router.get('/:id', getActivityById);
router.post('/', protect, authorize('admin'), createActivity);
router.put('/:id', protect, authorize('admin'), updateActivity);
router.delete('/:id', protect, authorize('admin'), deleteActivity);

module.exports = router;
