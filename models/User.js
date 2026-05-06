const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['donor', 'volunteer', 'receiver', 'admin', 'biogas'],
    required: [true, 'Please select a role']
  },
  phone: {
    type: String,
    required: [true, 'Please provide a phone number']
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      index: '2dsphere'
    }
  },
  organizationName: {
    type: String,
    required: function () {
      return this.role === 'receiver' || this.role === 'donor';
    }
  },
  organizationType: {
    type: String,
    enum: ['restaurant', 'function_hall', 'individual', 'orphanage', 'school', 'old_age_home', 'mental_health_facility', 'ngo', 'shelter', 'other'],
    required: function () {
      return this.role === 'receiver' || this.role === 'donor';
    }
  },
  verified: {
    type: Boolean,
    default: false
  },
  blocked: {
    type: Boolean,
    default: false
  },
  profileImage: String,
  rating: {
    type: Number,
    default: 0
  },
  totalDeliveries: {
    type: Number,
    default: 0
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  }
}, {
  timestamps: true
});

userSchema.pre('save', async function (next) {
  // Sync location from address.coordinates
  if (this.address && this.address.coordinates && this.address.coordinates.lat && this.address.coordinates.lng) {
    this.location = {
      type: 'Point',
      coordinates: [this.address.coordinates.lng, this.address.coordinates.lat]
    };
  }
  
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
