const express = require('express');
const router = express.Router();
const {
  createRecycleRequest,
  getMyRecycleRequests,
  getBiogasRequests,
  getBiogasPlants,
  getRecycleRequest,
  updateRecycleRequest,
  pickupRecycleRequest,
  rejectRecycleRequest
} = require('../controllers/recycleController');
const { protect, authorize } = require('../middleware/auth');

router.get('/plants', getBiogasPlants);
router.post('/', protect, createRecycleRequest);
router.get('/my', protect, getMyRecycleRequests);
router.get('/biogas/requests', protect, authorize('biogas'), getBiogasRequests);
router.put('/:id/pickup', protect, authorize('biogas'), pickupRecycleRequest);
router.put('/:id/reject', protect, authorize('biogas'), rejectRecycleRequest);
router.get('/:id', protect, getRecycleRequest);
router.put('/:id', protect, updateRecycleRequest);

module.exports = router;
