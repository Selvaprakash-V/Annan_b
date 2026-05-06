const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
    date: {
        type: Date,
        required: true,
        unique: true,
        default: () => new Date().setHours(0, 0, 0, 0)
    },
    mealsServed: {
        type: Number,
        default: 0
    },
    foodSavedKg: {
        type: Number,
        default: 0
    },
    co2SavedKg: {
        type: Number,
        default: 0
    },
    activeDonors: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    activeVolunteers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }]
}, {
    timestamps: true
});

module.exports = mongoose.model('Analytics', analyticsSchema);
