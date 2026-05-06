const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  text: {
    type: String,
    trim: true
  },
  // optionally associate with a donation or organization
  donation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Donation'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Review', reviewSchema);
