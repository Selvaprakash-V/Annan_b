const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['free_food', 'donate_food', 'water'],
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: String,
  foodTypes: [String],
  quantity: String,
  availableFrom: Date,
  availableTill: Date,
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
    address: String,
    landmark: String,
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  contactNumber: String,
  images: [String],
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected', 'expired'],
    default: 'pending',
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  verifiedAt: Date,
  views: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Add 2dsphere index for geospatial queries
listingSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Listing', listingSchema);
