const express = require('express');
const { protect, authorize } = require('../middlewares/authMiddleware');
const {
  createPayment,
  getMyPayments,
  getPaymentById,
  getAllPayments
} = require('../controllers/paymentController');

const router = express.Router();

router.use(protect);
router.post('/', createPayment);
router.get('/', getMyPayments);
router.get('/:id', getPaymentById);
router.get('/admin/all', authorize('admin'), getAllPayments);

module.exports = router;
