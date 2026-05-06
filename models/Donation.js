const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  donor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Please provide a title'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Please provide a description']
  },
  category: {
    type: String,
    enum: ['veg', 'non-veg'],
    required: [true, 'Please select food category']
  },
  quantity: {
    value: {
      type: Number,
      required: [true, 'Please provide quantity']
    },
    unit: {
      type: String,
      enum: ['people', 'kg', 'plates'],
      required: true
    }
  },
  preparedTime: {
    type: Date,
    required: [true, 'Please provide prepared time']
  },
  expiryWindow: {
    type: Number,
    required: [true, 'Please provide expiry window in hours']
  },
  expiryTime: {
    type: Date
  },
  pickupAddress: {
    street: {
      type: String,
      required: true
    },
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    pincode: {
      type: String,
      required: true
    },
    mapLink: String,
    liveLocation: {
      type: new mongoose.Schema({
        type: {
          type: String,
          enum: ['Point'],
          required: true,
          default: 'Point'
        },
        coordinates: {
          type: [Number], // [lng, lat]
          required: true,
          validate: {
            validator: function (coords) {
              return Array.isArray(coords) && coords.length === 2 && coords.every(c => typeof c === 'number' && isFinite(c));
            },
            message: 'pickupAddress.liveLocation.coordinates must be an array of two finite numbers [lng, lat]'
          }
        }
      }, { _id: false }),
      required: false
    }
  },
  images: [{
    url: String,
    publicId: String
  }],
  status: {
    type: String,
    enum: ['posted', 'accepted', 'assigned', 'picked_up', 'in_transit', 'delivered', 'verified', 'expired', 'disputed', 'cancelled'],
    default: 'posted'
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  volunteer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assignment'
  },
  lockedByReceiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lockedAt: Date,
  acceptedAt: Date,
  assignedAt: Date,
  pickedUpAt: Date,
  deliveredAt: Date,
  verifiedAt: Date,
  urgency: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  },
  cancellationReason: {
    type: String
  }
}, {
  timestamps: true
});

donationSchema.pre('save', function (next) {
  if (this.preparedTime && this.expiryWindow) {
    this.expiryTime = new Date(this.preparedTime.getTime() + this.expiryWindow * 60 * 60 * 1000);
  }

  if (this.expiryTime) {
    const now = new Date();
    const timeLeft = this.expiryTime - now;
    const hoursLeft = timeLeft / (1000 * 60 * 60);

    if (hoursLeft <= 1) {
      this.urgency = 'critical';
    } else if (hoursLeft <= 2) {
      this.urgency = 'high';
    } else if (hoursLeft <= 4) {
      this.urgency = 'medium';
    } else {
      this.urgency = 'low';
    }
  }

  next();
});

donationSchema.index({ 'pickupAddress.liveLocation': '2dsphere' });

module.exports = mongoose.model('Donation', donationSchema);
