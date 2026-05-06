const express = require('express');
const {
  getStats,
  getPendingListings,
  verifyListing,
  getNGOs,
  reviewNGO,
  getVolunteers,
  activateVolunteer,
  reviewVolunteer,
  forceDeleteListing
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/adminMiddleware');

const router = express.Router();

// Apply auth middleware to all routes, then admin check
router.use(protect);
router.use(adminOnly);

// Stats
router.get('/stats', getStats);

// Listings
router.get('/listings/pending', getPendingListings);
router.put('/listings/:id/verify', verifyListing);
router.delete('/listings/:id/force', forceDeleteListing);

// NGOs
router.get('/ngos', getNGOs);
router.put('/ngos/:id/review', reviewNGO);

// Volunteers
router.get('/volunteers', getVolunteers);
router.put('/volunteers/:id/activate', activateVolunteer);
router.put('/volunteers/:id/review', reviewVolunteer);

module.exports = router;
