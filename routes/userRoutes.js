const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { uploadToCloudinary } = require('../utils/cloudinaryHelper');

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', protect, upload.single('avatar'), async (req, res) => {
  try {
    const { name, phone, bio } = req.body;
    const updateData = {};

    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (bio) updateData.bio = bio;

    // Handle avatar upload
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'annam/avatars');
      updateData.avatar = result.url;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password -refreshToken');

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// @desc    Change password
// @route   PUT /api/users/change-password
// @access  Private
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    // Check if user has password (not Google OAuth user)
    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: 'Use Google to manage your password'
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Validate new password
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New passwords do not match'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters'
      });
    }

    // Hash and save new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @desc    Get user stats
// @route   GET /api/users/stats/:userId
// @access  Public
router.get('/stats/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Import models
    const Listing = require('../models/Donation');
    const RecycleRequest = require('../models/RecycleRequest');

    const totalListings = await Listing.countDocuments({ donor: req.params.userId });
    const verifiedListings = await Listing.countDocuments({ 
      donor: req.params.userId, 
      status: 'verified' 
    });
    const totalRecycleRequests = await RecycleRequest.countDocuments({ 
      submittedBy: req.params.userId 
    });

    res.json({
      success: true,
      data: {
        totalListings,
        verifiedListings,
        totalRecycleRequests,
        memberSince: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
