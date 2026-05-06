const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// @route   GET /api/organizations/nearby
// @desc    Get nearby organizations (receivers)
// @access  Public
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 10000 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    // Convert radius from meters to radians (Earth radius = 6378100 meters)
    const radiusInRadians = parseFloat(radius) / 6378100;

    // Find all receiver organizations near the location
    const organizations = await User.find({
      role: 'receiver',
      verified: true,
      location: {
        $geoWithin: {
          $centerSphere: [[parseFloat(lng), parseFloat(lat)], radiusInRadians]
        }
      }
    }).select('name organizationName organizationType address phone email location');

    res.json({
      success: true,
      count: organizations.length,
      data: organizations
    });
  } catch (error) {
    console.error('Error fetching nearby organizations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch organizations',
      error: error.message
    });
  }
});

// @route   GET /api/organizations
// @desc    Get all organizations with filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { type, city, state } = req.query;
    
    const query = {
      role: 'receiver',
      verified: true
    };

    if (type) query.organizationType = type;
    if (city) query['address.city'] = new RegExp(city, 'i');
    if (state) query['address.state'] = new RegExp(state, 'i');

    const organizations = await User.find(query)
      .select('name organizationName organizationType address phone email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: organizations.length,
      data: organizations
    });
  } catch (error) {
    console.error('Error fetching organizations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch organizations',
      error: error.message
    });
  }
});

// @route   GET /api/organizations/:id
// @desc    Get organization by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const organization = await User.findOne({
      _id: req.params.id,
      role: 'receiver'
    }).select('name organizationName organizationType address phone email rating totalDeliveries');

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    res.json({
      success: true,
      data: organization
    });
  } catch (error) {
    console.error('Error fetching organization:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch organization',
      error: error.message
    });
  }
});

module.exports = router;
