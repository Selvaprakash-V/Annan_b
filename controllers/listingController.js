const Listing = require('../models/Listing');
const User = require('../models/User');
const ErrorResponse = require('../utils/apiError');
const cloudinary = require('../config/cloudinary');

// @desc    Upload images to Cloudinary
// @route   POST /api/listings/upload-images
// @access  Private
exports.uploadImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return next(new ErrorResponse('Please upload at least one image', 400));
    }
    
    const images = req.files.map((file) => ({
      url: file.path,
      public_id: file.filename,
    }));

    res.status(200).json({
      success: true,
      data: images,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a listing
// @route   PUT /api/listings/:id
// @access  Private
exports.updateListing = async (req, res, next) => {
  try {
    let listing = await Listing.findById(req.params.id);

    if (!listing) {
      return next(new ErrorResponse(`Listing not found with id of ${req.params.id}`, 404));
    }

    // Make sure user is listing owner
    if (listing.provider.toString() !== req.user.id && req.user.role !== 'admin') {
      return next(new ErrorResponse(`User ${req.params.id} is not authorized to update this listing`, 401));
    }

    listing = await Listing.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      data: listing,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a listing
// @route   DELETE /api/listings/:id
// @access  Private
exports.deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return next(new ErrorResponse(`Listing not found with id of ${req.params.id}`, 404));
    }

    // Make sure user is listing owner
    if (listing.provider.toString() !== req.user.id && req.user.role !== 'admin') {
      return next(new ErrorResponse(`User ${req.params.id} is not authorized to delete this listing`, 401));
    }

    await listing.remove();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get listings near a location
// @route   GET /api/listings/nearby
// @access  Public
exports.getNearbyListings = async (req, res, next) => {
  const { lat, lng, radius = 30, type, page = 1, limit = 20 } = req.query;

  if (!lat || !lng) {
    return next(new ErrorResponse('Latitude and longitude are required', 400));
  }

  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);
  const radiusInMeters = parseFloat(radius) * 1000;

  const query = {
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude],
        },
        $maxDistance: radiusInMeters,
      },
    },
    status: 'verified',
  };

  if (type && type !== 'all') {
    query.type = type;
  }

  try {
    const listings = await Listing.find(query)
      .populate('postedBy', 'name avatar')
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    // Note: $near automatically sorts by distance.
    // To manually add distance, you'd use $geoNear aggregation, which is more complex.
    // For simplicity, we'll rely on the automatic sort.

    const total = await Listing.countDocuments(query);

    res.status(200).json({
      success: true,
      count: listings.length,
      total,
      page: parseInt(page),
      radius: parseInt(radius),
      data: listings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single listing
// @route   GET /api/listings/:id
// @access  Public
exports.getListingById = async (req, res, next) => {
  try {
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    ).populate('postedBy', 'name avatar role');

    if (!listing) {
      return next(
        new ErrorResponse(`Listing not found with id of ${req.params.id}`, 404)
      );
    }
    res.status(200).json({ success: true, data: listing });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new listing
// @route   POST /api/listings
// @access  Private
exports.createListing = async (req, res, next) => {
  req.body.postedBy = req.user.id;

  try {
    const listing = await Listing.create(req.body);
    res.status(201).json({
      success: true,
      data: listing,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's listings
// @route   GET /api/listings/my
// @access  Private
exports.getMyListings = async (req, res, next) => {
    try {
        const listings = await Listing.find({ postedBy: req.user.id });
        res.status(200).json({
            success: true,
            count: listings.length,
            data: listings
        });
    } catch (error) {
        next(error);
    }
};
