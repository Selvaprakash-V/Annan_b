const Volunteer = require('../models/Volunteer');
const NGO = require('../models/NGO');
const ErrorResponse = require('../utils/apiError');
const cloudinary = require('../config/cloudinary');

// @desc    Submit volunteer application
// @route   POST /api/join/volunteer
// @access  Public
exports.submitVolunteer = async (req, res, next) => {
  try {
    const { name, email, phone, city, age, availability, skills, motivation } = req.body;

    // Check if already applied
    const existing = await Volunteer.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already applied' });
    }

    const volunteer = await Volunteer.create({
      name,
      email,
      phone,
      city,
      age,
      availability,
      skills,
      motivation,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully!',
      data: volunteer
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit NGO application
// @route   POST /api/join/ngo
// @access  Public
exports.submitNGO = async (req, res, next) => {
  try {
    const {
      organizationName,
      registrationNumber,
      contactPerson,
      email,
      phone,
      address,
      city,
      state,
      description,
      areasOfWork,
      website
    } = req.body;

    // Check if registration number already exists
    const existing = await NGO.findOne({ registrationNumber });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This registration number has already been submitted'
      });
    }

    let documentUrl = null;

    // Handle document upload if provided
    if (req.file) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path, {
          folder: 'annam/ngos',
          resource_type: 'auto'
        });
        documentUrl = result.secure_url;
      } catch (error) {
        return next(new ErrorResponse('Error uploading document', 500));
      }
    }

    const ngo = await NGO.create({
      organizationName,
      registrationNumber,
      contactPerson,
      email,
      phone,
      address,
      city,
      state,
      description,
      areasOfWork,
      website,
      documentUrl,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'NGO application submitted successfully!',
      data: ngo
    });
  } catch (error) {
    next(error);
  }
};