const express = require('express');
const {
  getNearbyListings,
  getListingById,
  createListing,
  getMyListings,
  uploadImages,
  updateListing,
  deleteListing,
} = require('../controllers/listingController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.route('/nearby').get(getNearbyListings);
router.route('/my').get(protect, getMyListings);

router.route('/upload').post(protect, upload.array('images', 4), uploadImages);

router.route('/').post(protect, createListing);

router.route('/:id')
  .get(getListingById)
  .put(protect, updateListing)
  .delete(protect, deleteListing);

module.exports = router;
