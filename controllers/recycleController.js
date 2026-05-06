const RecycleRequest = require('../models/RecycleRequest');

// Hardcoded biogas plants data
const biogasPlants = [
  {
    id: 1,
    name: "GreenFuel Biogas Plant",
    address: "Industrial Area, Chennai",
    distance: "12 km",
    accepts: ["Cooked Food", "Raw Vegetables", "Fruits", "Mixed"],
    contactPhone: "044-12345678",
    operatingHours: "Mon-Sat: 8AM - 6PM",
    capacity: "500 kg/day",
    coordinates: [80.2707, 13.0827]
  },
  {
    id: 2,
    name: "BioEnergy Solutions",
    address: "Ambattur, Chennai",
    distance: "18 km",
    accepts: ["All types"],
    contactPhone: "044-87654321",
    operatingHours: "Mon-Sun: 7AM - 8PM",
    capacity: "1000 kg/day",
    coordinates: [80.1685, 13.1143]
  },
  {
    id: 3,
    name: "Organic Waste Converter",
    address: "Perungudi, Chennai",
    distance: "25 km",
    accepts: ["Cooked Food", "Dairy", "Bread/Bakery"],
    contactPhone: "044-11223344",
    operatingHours: "Mon-Fri: 9AM - 5PM",
    capacity: "300 kg/day",
    coordinates: [80.2430, 12.9716]
  }
];

// @desc    Create new recycle request
// @route   POST /api/recycle
// @access  Private
exports.createRecycleRequest = async (req, res) => {
  try {
    const recycleData = {
      ...req.body,
      submittedBy: req.user._id
    };

    const recycleRequest = await RecycleRequest.create(recycleData);
    await recycleRequest.populate('submittedBy', 'name');

    res.status(201).json({
      success: true,
      data: recycleRequest
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user's recycle requests
// @route   GET /api/recycle/my
// @access  Private
exports.getMyRecycleRequests = async (req, res) => {
  try {
    const requests = await RecycleRequest.find({ submittedBy: req.user._id })
      .populate('submittedBy', 'name')
      .sort('-createdAt');

    res.json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get recycle requests for biogas dashboard
// @route   GET /api/recycle/biogas/requests
// @access  Private (Biogas only)
exports.getBiogasRequests = async (req, res) => {
  try {
    const requests = await RecycleRequest.find({
      status: { $in: ['pending', 'collected'] }
    })
      .populate('submittedBy', 'name email phone address')
      .sort('-createdAt');

    res.json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



// @desc    Get biogas plants
// @route   GET /api/recycle/plants
// @access  Public
exports.getBiogasPlants = (req, res) => {
  res.json({
    success: true,
    count: biogasPlants.length,
    data: biogasPlants
  });
};

// @desc    Get single recycle request
// @route   GET /api/recycle/:id
// @access  Private
exports.getRecycleRequest = async (req, res) => {
  try {
    const request = await RecycleRequest.findById(req.params.id)
      .populate('submittedBy', 'name email phone');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Recycle request not found'
      });
    }

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update recycle request status
// @route   PUT /api/recycle/:id
// @access  Private (Admin only)
exports.updateRecycleRequest = async (req, res) => {
  try {
    const request = await RecycleRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Recycle request not found'
      });
    }

    const updatedRequest = await RecycleRequest.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: updatedRequest
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Pick up a recycle request
// @route   PUT /api/recycle/:id/pickup
// @access  Private (Biogas only)
exports.pickupRecycleRequest = async (req, res) => {
  try {
    const request = await RecycleRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Recycle request not found'
      });
    }

    if (request.status === 'processed') {
      return res.status(400).json({
        success: false,
        message: 'This recycle request is already completed'
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot pick up this recycle request'
      });
    }

    request.status = 'processed';
    request.assignedBiogas = req.user._id;
    request.assignedPlant = req.user.organizationName || req.user.name;
    request.pickedUpAt = new Date();

    await request.save();
    await request.populate('submittedBy', 'name email phone address');
    await request.populate('assignedBiogas', 'name email organizationName');

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Reject a recycle request
// @route   PUT /api/recycle/:id/reject
// @access  Private (Biogas only)
exports.rejectRecycleRequest = async (req, res) => {
  try {
    const request = await RecycleRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Recycle request not found'
      });
    }

    if (request.status === 'processed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot reject an already picked up request'
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot reject this recycle request'
      });
    }

    request.status = 'pending';
    await request.save();
    await request.populate('submittedBy', 'name email phone address');

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};
