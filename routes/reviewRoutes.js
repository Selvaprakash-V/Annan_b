const express = require('express');
const router = express.Router();
const { createReview, getUserReviews, getAllReviews } = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');

router.post('/', protect, createReview);
router.get('/me', protect, getUserReviews);
router.get('/user/:userId', protect, getUserReviews);

// admin route
// public list
router.get('/', getAllReviews);

module.exports = router;
