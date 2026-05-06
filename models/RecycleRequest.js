const mongoose = require('mongoose');

const recycleRequestSchema = new mongoose.Schema({
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  foodDescription: {
    type: String,
    required: [true, 'Please describe the food'],
    minlength: 10,
    maxlength: 200
  },
  foodTypes: {
    type: [String],
    required: [true, 'Please select at least one food type'],
    enum: [
      'Cooked Food',
      'Raw Vegetables',
      'Fruits',
      'Bread/Bakery',
      'Dairy',
      'Vegetable Peels/Scraps',
      'Fruit Peels/Scraps',
      'Eggshells',
      'Tea/Coffee Grounds',
      'Garden Waste',
      'Mixed'
    ]
  },
  quantity: {
    type: String,
    required: [true, 'Please specify quantity']
  },
  condition: {
    type: String,
    required: [true, 'Please specify food condition'],
    enum: [
      'Fresh Kitchen Waste',
      'Vegetable Scraps',
      'Slightly Expired',
      'Day Old',
      'Partially Spoiled',
      'Fully Spoiled'
    ]
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true
    },
    address: {
      type: String,
      required: true
    },
    landmark: String
  },
  preferredPickupTime: {
    type: Date,
    required: [true, 'Please specify preferred pickup time']
  },
  contactNumber: {
    type: String,
    required: [true, 'Please provide contact number'],
    match: [/^\d{10}$/, 'Please provide a valid 10-digit phone number']
  },
  additionalNotes: {
    type: String,
    maxlength: 300
  },
  status: {
    type: String,
    enum: ['pending', 'assigned', 'collected', 'processed'],
    default: 'pending'
  },
  assignedBiogas: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignedPlant: String,
  pickedUpAt: Date,
  images: [String]
}, {
  timestamps: true
});

// Geo index for location-based queries
recycleRequestSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('RecycleRequest', recycleRequestSchema);
