const express = require('express');
const { protect, authorize } = require('../middlewares/authMiddleware');
const {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getAllBookings
} = require('../controllers/bookingController');

const router = express.Router();

router.use(protect);
router.post('/', createBooking);
router.get('/', getMyBookings);
router.get('/:id', getBookingById);
router.put('/:id/cancel', cancelBooking);
router.get('/admin/all', authorize('admin'), getAllBookings);

module.exports = router;
