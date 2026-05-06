const Review = require('../models/Review');
const User = require('../models/User');

// Create a review for the current user
exports.createReview = async (req, res) => {
  try {
    const { rating, text, donation } = req.body;
    const review = await Review.create({
      user: req.user._id,
      rating,
      text,
      donation
    });

    // Optionally update user rating aggregate (simple approach)
    const agg = await Review.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$user', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);
    if (agg && agg[0]) {
      await User.findByIdAndUpdate(req.user._id, { rating: agg[0].avg, totalDeliveries: agg[0].count });
    }

    res.status(201).json({ success: true, data: review });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get reviews for a given user id (or current user)
exports.getUserReviews = async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id;
    const reviews = await Review.find({ user: userId }).sort('-createdAt');
    res.json({ success: true, data: reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get all reviews (admin)
exports.getAllReviews = async (req, res) => {
  try {
    const reviews = await Review.find().sort('-createdAt').populate('user', 'name organizationName profileImage');
    res.json({ success: true, data: reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
