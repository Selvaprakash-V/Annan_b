const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  phone: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  age: {
    type: Number,
    min: 16,
    max: 80
  },
  availability: {
    type: String,
    required: true,
    enum: ['Weekdays', 'Weekends', 'Mornings', 'Evenings', 'Full Time']
  },
  areaOfInterest: [
    {
      type: String,
      enum: ['Food Distribution', 'Hunger Relief', 'Waste Management', 'Community Kitchen', 'Water Supply', 'Child Welfare']
    }
  ],
  skills: [
    {
      type: String,
      enum: ['Driving', 'Cooking', 'Distribution', 'Social Media', 'Event Management', 'Language']
    }
  ],
  experience: {
    type: String,
    required: true,
    maxlength: 500
  },
  motivation: {
    type: String,
    maxlength: 300
  },
  documentUrl: String,
  status: {
    type: String,
    enum: ['pending', 'approved', 'active', 'inactive', 'rejected'],
    default: 'pending'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  linkedUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: Date,
  reviewNote: String,
  activatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  activatedAt: Date,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Volunteer', volunteerSchema);