const express = require('express');
const { protect, authorize } = require('../middlewares/authMiddleware');
const {
  getPackages,
  getPackageById,
  createPackage,
  updatePackage,
  deletePackage
} = require('../controllers/packageController');

const router = express.Router();

router.get('/', getPackages);
router.get('/:id', getPackageById);
router.post('/', protect, authorize('admin'), createPackage);
router.put('/:id', protect, authorize('admin'), updatePackage);
router.delete('/:id', protect, authorize('admin'), deletePackage);

module.exports = router;
