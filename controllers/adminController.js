const Listing = require('../models/Listing');
const NGO = require('../models/NGO');
const Volunteer = require('../models/Volunteer');
const User = require('../models/User');
const Notification = require('../models/Notification');
const ErrorResponse = require('../utils/apiError');

// Helper to create notifications
const createNotification = async (recipientId, type, title, message, data = null) => {
  try {
    await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      data,
      isRead: false
    });
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

// @desc    Get admin dashboard stats
// @route   GET /api/admin/stats
// @access  Private/Admin
exports.getStats = async (req, res, next) => {
  try {
    const [
      totalListings,
      pendingListings,
      verifiedListings,
      rejectedListings,
      todayListings,
      totalNGOs,
      pendingNGOs,
      approvedNGOs,
      totalVolunteers,
      pendingVolunteers,
      activeVolunteers,
      totalUsers,
      todayUsers
    ] = await Promise.all([
      Listing.countDocuments({}),
      Listing.countDocuments({ status: 'pending' }),
      Listing.countDocuments({ status: 'verified' }),
      Listing.countDocuments({ status: 'rejected' }),
      Listing.countDocuments({
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
      }),
      NGO.countDocuments({}),
      NGO.countDocuments({ status: 'pending' }),
      NGO.countDocuments({ status: 'approved' }),
      Volunteer.countDocuments({}),
      Volunteer.countDocuments({ status: 'pending' }),
      Volunteer.countDocuments({ status: 'active' }),
      User.countDocuments({}),
      User.countDocuments({
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
      })
    ]);

    res.status(200).json({
      success: true,
      data: {
        listings: {
          total: totalListings,
          pending: pendingListings,
          verified: verifiedListings,
          rejected: rejectedListings,
          today: todayListings
        },
        ngos: {
          total: totalNGOs,
          pending: pendingNGOs,
          approved: approvedNGOs
        },
        volunteers: {
          total: totalVolunteers,
          pending: pendingVolunteers,
          active: activeVolunteers
        },
        users: {
          total: totalUsers,
          newToday: todayUsers
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get pending listings for verification
// @route   GET /api/admin/listings/pending
// @access  Private/Admin
exports.getPendingListings = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const listings = await Listing.find({ status: 'pending' })
      .populate('postedBy', 'name email phone')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit);

    const total = await Listing.countDocuments({ status: 'pending' });

    res.status(200).json({
      success: true,
      data: listings,
      pagination: { total, pages: Math.ceil(total / limit), currentPage: page }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify or reject a listing
// @route   PUT /api/admin/listings/:id/verify
// @access  Private/Admin
exports.verifyListing = async (req, res, next) => {
  try {
    const { action, note } = req.body;
    const listingId = req.params.id;

    if (!['approve', 'reject'].includes(action)) {
      return next(new ErrorResponse('Invalid action. Must be approve or reject.', 400));
    }

    let listing = await Listing.findById(listingId).populate('postedBy');

    if (!listing) {
      return next(new ErrorResponse('Listing not found', 404));
    }

    if (action === 'approve') {
      listing.status = 'verified';
      listing.verifiedBy = req.user.id;
      listing.verifiedAt = new Date();

      // Create notification for listing owner
      await createNotification(
        listing.postedBy._id,
        'listing_verified',
        'Your listing is live!',
        `"${listing.title}" is now visible on the map.`,
        { listingId: listing._id }
      );
    } else if (action === 'reject') {
      listing.status = 'rejected';

      // Create notification for listing owner
      await createNotification(
        listing.postedBy._id,
        'listing_rejected',
        'Listing not approved',
        note || 'Did not meet guidelines.',
        { listingId: listing._id }
      );
    }

    await listing.save();

    res.status(200).json({
      success: true,
      message: `Listing ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      data: listing
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get NGO applications
// @route   GET /api/admin/ngos
// @access  Private/Admin
exports.getNGOs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;
    const status = req.query.status || 'all';

    let query = {};
    if (status !== 'all') {
      query.status = status;
    }

    const ngos = await NGO.find(query)
      .populate('reviewedBy', 'name email')
      .populate('linkedUserId', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await NGO.countDocuments(query);

    res.status(200).json({
      success: true,
      data: ngos,
      pagination: { total, pages: Math.ceil(total / limit), currentPage: page }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Review NGO application
// @route   PUT /api/admin/ngos/:id/review
// @access  Private/Admin
exports.reviewNGO = async (req, res, next) => {
  try {
    const { action, note } = req.body;
    const ngoId = req.params.id;

    if (!['approve', 'reject'].includes(action)) {
      return next(new ErrorResponse('Invalid action', 400));
    }

    let ngo = await NGO.findById(ngoId);

    if (!ngo) {
      return next(new ErrorResponse('NGO not found', 404));
    }

    if (action === 'approve') {
      // Find or create user with NGO email
      let user = await User.findOne({ email: ngo.email });

      if (!user) {
        user = await User.create({
          name: ngo.contactPerson,
          email: ngo.email,
          phone: ngo.phone,
          role: 'ngo',
          password: 'change_password_on_first_login' // Placeholder
        });
      } else {
        user.role = 'ngo';
        await user.save();
      }

      ngo.status = 'approved';
      ngo.reviewedBy = req.user.id;
      ngo.reviewedAt = new Date();
      ngo.linkedUserId = user._id;

      await createNotification(
        user._id,
        'ngo_approved',
        'Your NGO is approved!',
        `Welcome to Annam! Your organization "${ngo.organizationName}" is now registered.`,
        { ngoId: ngo._id }
      );
    } else if (action === 'reject') {
      ngo.status = 'rejected';
      ngo.reviewedBy = req.user.id;
      ngo.reviewedAt = new Date();
      ngo.reviewNote = note;

      // Find user by email to send rejection notification
      const user = await User.findOne({ email: ngo.email });
      if (user) {
        await createNotification(
          user._id,
          'ngo_rejected',
          'NGO application not approved',
          note || 'Your application did not meet our requirements.',
          { ngoId: ngo._id }
        );
      }
    }

    await ngo.save();

    res.status(200).json({
      success: true,
      message: `NGO ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      data: ngo
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get volunteer applications
// @route   GET /api/admin/volunteers
// @access  Private/Admin
exports.getVolunteers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;
    const status = req.query.status || 'all';

    let query = {};
    if (status !== 'all') {
      query.status = status;
    }

    const volunteers = await Volunteer.find(query)
      .populate('userId', 'name email phone')
      .populate('activatedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Volunteer.countDocuments(query);

    res.status(200).json({
      success: true,
      data: volunteers,
      pagination: { total, pages: Math.ceil(total / limit), currentPage: page }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate or deactivate volunteer
// @route   PUT /api/admin/volunteers/:id/activate
// @access  Private/Admin
exports.activateVolunteer = async (req, res, next) => {
  try {
    const { action } = req.body;
    const volunteerId = req.params.id;

    if (!['activate', 'deactivate'].includes(action)) {
      return next(new ErrorResponse('Invalid action', 400));
    }

    let volunteer = await Volunteer.findById(volunteerId);

    if (!volunteer) {
      return next(new ErrorResponse('Volunteer not found', 404));
    }

    if (action === 'activate') {
      volunteer.status = 'active';
      volunteer.activatedBy = req.user.id;
      volunteer.activatedAt = new Date();

      if (volunteer.userId) {
        await createNotification(
          volunteer.userId,
          'volunteer_activated',
          'You are now an active volunteer!',
          'Welcome to the Annam volunteer team. Keep up the great work!',
          { volunteerId: volunteer._id }
        );
      }
    } else if (action === 'deactivate') {
      volunteer.status = 'inactive';
    }

    await volunteer.save();

    res.status(200).json({
      success: true,
      message: `Volunteer ${action === 'activate' ? 'activated' : 'deactivated'} successfully`,
      data: volunteer
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Review volunteer application (approve/reject)
// @route   PUT /api/admin/volunteers/:id/review
// @access  Private/Admin
exports.reviewVolunteer = async (req, res, next) => {
  try {
    const { action, note } = req.body;
    const volunteerId = req.params.id;

    if (!['approve', 'reject'].includes(action)) {
      return next(new ErrorResponse('Invalid action', 400));
    }

    let volunteer = await Volunteer.findById(volunteerId);

    if (!volunteer) {
      return next(new ErrorResponse('Volunteer not found', 404));
    }

    if (action === 'approve') {
      // Find or create user with volunteer email
      let user = await User.findOne({ email: volunteer.email });

      if (!user) {
        user = await User.create({
          name: volunteer.name,
          email: volunteer.email,
          phone: volunteer.phone,
          role: 'volunteer',
          password: 'change_password_on_first_login' // Placeholder
        });
      } else {
        user.role = 'volunteer';
        await user.save();
      }

      volunteer.status = 'approved';
      volunteer.reviewedBy = req.user.id;
      volunteer.reviewedAt = new Date();
      volunteer.linkedUserId = user._id;

      await createNotification(
        user._id,
        'volunteer_approved',
        'Welcome to Annam Volunteers!',
        'Your volunteer application has been approved. You can now start contributing to our community.',
        { volunteerId: volunteer._id }
      );
    } else if (action === 'reject') {
      volunteer.status = 'rejected';
      volunteer.reviewedBy = req.user.id;
      volunteer.reviewedAt = new Date();
      volunteer.reviewNote = note;

      // Find user by email to send rejection notification
      const user = await User.findOne({ email: volunteer.email });
      if (user) {
        await createNotification(
          user._id,
          'volunteer_rejected',
          'Volunteer application status',
          note || 'Your application did not meet our requirements.',
          { volunteerId: volunteer._id }
        );
      }
    }

    await volunteer.save();

    res.status(200).json({
      success: true,
      message: `Volunteer ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      data: volunteer
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Force delete a listing (admin only)
// @route   DELETE /api/admin/listings/:id/force
// @access  Private/Admin
exports.forceDeleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return next(new ErrorResponse('Listing not found', 404));
    }

    // Delete images from Cloudinary (future enhancement)
    // For now, just delete from DB
    await Listing.findByIdAndRemove(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Listing deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

exports.blockUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { blocked: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.unblockUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { blocked: false },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const Analytics = require('../models/Analytics');

exports.getAnalytics = async (req, res) => {
  try {
    const totalImpact = await Analytics.aggregate([
      {
        $group: {
          _id: null,
          totalMealsServed: { $sum: '$mealsServed' },
          totalFoodSavedKg: { $sum: '$foodSavedKg' },
          totalCo2SavedKg: { $sum: '$co2SavedKg' }
        }
      }
    ]);

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyProgress = await Analytics.find({ date: { $gte: sevenDaysAgo } }).sort('date');

    const topDonors = await User.find({ role: 'donor' })
      .sort('-totalDonationsMade')
      .limit(5)
      .select('name organizationName organizationType totalDonationsMade profileImage');

    const topVolunteers = await User.find({ role: 'volunteer' })
      .sort('-totalDeliveries')
      .limit(5)
      .select('name totalDeliveries profileImage rating');

    res.json({
      success: true,
      data: {
        impact: totalImpact[0] || { totalMealsServed: 0, totalFoodSavedKg: 0, totalCo2SavedKg: 0 },
        weeklyProgress,
        leaderboards: {
          donors: topDonors,
          volunteers: topVolunteers
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalDonors = await User.countDocuments({ role: 'donor' });
    const totalVolunteers = await User.countDocuments({ role: 'volunteer' });
    const totalReceivers = await User.countDocuments({ role: 'receiver' });

    const totalDonations = await Donation.countDocuments({ isDeleted: false });
    const activeDonations = await Donation.countDocuments({ status: { $in: ['posted', 'accepted', 'picked_up'] }, isDeleted: false });
    const completedDonations = await Donation.countDocuments({ status: 'verified', isDeleted: false });

    const recentDonations = await Donation.find({ isDeleted: false })
      .populate('donor', 'name organizationName')
      .sort('-createdAt')
      .limit(5);

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          donors: totalDonors,
          volunteers: totalVolunteers,
          receivers: totalReceivers
        },
        donations: {
          total: totalDonations,
          active: activeDonations,
          completed: completedDonations
        },
        recentDonations
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await user.deleteOne();

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
