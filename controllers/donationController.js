const Donation = require('../models/Donation');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinaryHelper');
const {
  notifyVolunteersNewDonation,
  notifyReceiversNewDonation,
  notifyDonor,
  notifyReceiver,
  notifyVolunteer
} = require('../utils/notificationHelper');

exports.createDonation = async (req, res) => {
  try {
    const donationData = {
      ...req.body,
      donor: req.user._id
    };

    // sanitize liveLocation: MongoDB requires a GeoJSON Point to have coordinates
    if (donationData.pickupAddress && donationData.pickupAddress.liveLocation) {
      const ll = donationData.pickupAddress.liveLocation;
      const coords = ll.coordinates;
      if (!coords || !Array.isArray(coords) || coords.length !== 2 || coords.some(c => c === '' || c === null || isNaN(Number(c)))) {
        // remove invalid liveLocation so MongoDB won't throw on insert
        delete donationData.pickupAddress.liveLocation;
      } else {
        // ensure numeric values
        donationData.pickupAddress.liveLocation.coordinates = [Number(coords[0]), Number(coords[1])];
      }
    }

    if (req.files && req.files.length > 0) {
      const imageUploads = await Promise.all(
        req.files.map(file => uploadToCloudinary(file.buffer, 'annam/donations'))
      );
      donationData.images = imageUploads;
    }

    const donation = await Donation.create(donationData);
    await donation.populate('donor', 'name organizationName phone');

    // Notify volunteers and receivers about new donation
    if (req.io) {
      await notifyVolunteersNewDonation(req.io, donation);
      await notifyReceiversNewDonation(req.io, donation);

      // Emit real-time event for new donation
      req.io.emit('newDonation', donation);
    }

    res.status(201).json({ success: true, data: donation });
  } catch (error) {
    console.error('createDonation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDonations = async (req, res) => {
  try {
    const { status, category, urgency, lat, lng, radius } = req.query;
    const maxDistance = Number(radius) || 50; // default 50km

    let query = { isDeleted: false };

    if (status) query.status = status;
    if (category) query.category = category;
    if (urgency) query.urgency = urgency;

    const lngNum = parseFloat(lng);
    const latNum = parseFloat(lat);

    if (Number.isFinite(lngNum) && Number.isFinite(latNum)) {
      query['pickupAddress.liveLocation'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lngNum, latNum]
          },
          $maxDistance: maxDistance * 1000
        }
      };
    }

    const donations = await Donation.find(query)
      .populate('donor', 'name organizationName phone address rating')
      .populate('receiver', 'name organizationName phone')
      .populate('volunteer', 'name phone rating')
      .sort('-createdAt')
      .lean();

    const result = donations.map(d => {
      const now = new Date();
      const hoursUntilExpiry = d.expiryTime ? (new Date(d.expiryTime) - now) / (1000 * 60 * 60) : 0;
      return {
        ...d,
        isHighRisk: hoursUntilExpiry > 0 && hoursUntilExpiry < 2
      };
    });

    res.json({ success: true, count: result.length, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDonation = async (req, res) => {
  try {
    const donation = await Donation.findOne({ _id: req.params.id, isDeleted: false })
      .populate('donor', 'name organizationName phone address email rating')
      .populate('receiver', 'name organizationName phone address')
      .populate('volunteer', 'name phone rating');

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    res.json({ success: true, data: donation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMyDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ donor: req.user._id, isDeleted: false })
      .populate('receiver', 'name organizationName phone')
      .populate('volunteer', 'name phone')
      .sort('-createdAt');

    res.json({ success: true, count: donations.length, data: donations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateDonation = async (req, res) => {
  try {
    let donation = await Donation.findOne({ _id: req.params.id, isDeleted: false });

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    if (donation.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    donation = await Donation.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.json({ success: true, data: donation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteDonation = async (req, res) => {
  try {
    const donation = await Donation.findOne({ _id: req.params.id, isDeleted: false });

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    if (donation.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    donation.isDeleted = true;
    donation.deletedAt = new Date();
    await donation.save();

    res.json({ success: true, message: 'Donation deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.acceptDonation = async (req, res) => {
  const session = await Donation.startSession();
  session.startTransaction();
  try {
    const donation = await Donation.findById(req.params.id).session(session);

    if (!donation) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    if (donation.status !== 'posted') {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Donation is already accepted or expired' });
    }

    donation.status = 'accepted';
    donation.receiver = req.user._id;
    donation.acceptedAt = new Date();

    await donation.save({ session });
    await session.commitTransaction();
    session.endSession();

    await donation.populate('donor receiver', 'name organizationName phone address');

    // Notify donor about acceptance
    if (req.io) {
      const receiverName = req.user.organizationName || req.user.name;
      await notifyDonor(
        req.io,
        donation.donor._id,
        'Donation Accepted',
        `Your donation "${donation.title}" has been accepted by ${receiverName}`,
        donation._id
      );
    }

    res.json({ success: true, data: donation });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.assignVolunteer = async (req, res) => {
  const mongoose = require('mongoose');
  const Assignment = require('../models/Assignment');

  const session = await Donation.startSession();
  session.startTransaction();
  try {
    const donation = await Donation.findById(req.params.id).session(session);

    if (!donation) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    if (donation.status !== 'accepted') {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Donation must be accepted first' });
    }

    if (donation.volunteer) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Volunteer already assigned' });
    }

    // Create an assignment record and link it to donation
    const assignment = await Assignment.create([
      {
        donation: donation._id,
        volunteer: req.user._id,
        receiver: donation.receiver,
        donor: donation.donor,
        status: 'assigned'
      }
    ], { session });

    donation.volunteer = req.user._id;
    donation.assignment = assignment[0]._id;
    donation.status = 'assigned';
    donation.assignedAt = new Date();

    await donation.save({ session });
    await session.commitTransaction();
    session.endSession();

    await donation.populate('donor receiver volunteer', 'name organizationName phone address');

    // Notify donor and receiver about volunteer assignment
    if (req.io) {
      const volunteerName = req.user.name;

      await notifyDonor(
        req.io,
        donation.donor._id,
        'Volunteer Assigned',
        `Volunteer ${volunteerName} will pick up your donation "${donation.title}"`,
        donation._id
      );

      if (donation.receiver) {
        await notifyReceiver(
          req.io,
          donation.receiver._id,
          'Volunteer Assigned',
          `Volunteer ${volunteerName} will deliver "${donation.title}" to you`,
          donation._id
        );
      }
    }

    res.json({ success: true, data: donation });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.markDelivered = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    if (!donation.volunteer || donation.volunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to deliver' });
    }

    if (donation.status !== 'in_transit') {
      return res.status(400).json({ success: false, message: 'Donation not in transit' });
    }

    donation.status = 'delivered';
    donation.deliveredAt = new Date();

    await donation.save();
    await donation.populate('donor receiver volunteer', 'name organizationName phone');

    // Notify receiver and donor about delivery
    if (req.io) {
      if (donation.receiver) {
        await notifyReceiver(
          req.io,
          donation.receiver._id,
          'Food Delivered',
          `"${donation.title}" has been delivered. Please verify receipt.`,
          donation._id
        );
      }

      await notifyDonor(
        req.io,
        donation.donor._id,
        'Food Delivered',
        `Your donation "${donation.title}" has been delivered`,
        donation._id
      );
    }

    res.json({ success: true, data: donation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.markPickedUp = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    if (!donation.volunteer || donation.volunteer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to mark pickup' });
    }

    if (donation.status !== 'assigned') {
      return res.status(400).json({ success: false, message: 'Donation not in assigned state' });
    }

    donation.status = 'in_transit';
    donation.pickedUpAt = new Date();

    await donation.save();
    await donation.populate('donor receiver volunteer', 'name organizationName phone');

    // Notify receiver and donor about pickup
    if (req.io) {
      if (donation.receiver) {
        await notifyReceiver(
          req.io,
          donation.receiver._id,
          'Pickup Confirmed',
          `Volunteer ${req.user.name} has picked up "${donation.title}" and is en route.`,
          donation._id
        );
      }

      await notifyDonor(
        req.io,
        donation.donor._id,
        'Food Collected',
        `Volunteer ${req.user.name} has picked up your donation "${donation.title}".`,
        donation._id
      );
    }

    res.json({ success: true, data: donation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.verifyDelivery = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    if (donation.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    donation.status = 'verified';
    donation.verifiedAt = new Date();

    await donation.save();

    // Update Analytics
    const Analytics = require('../models/Analytics');
    const User = require('../models/User');
    const today = new Date().setHours(0, 0, 0, 0);

    let kg = 0;
    let meals = 0;
    if (donation.quantity.unit === 'kg') {
      kg = donation.quantity.value;
      meals = kg * 2; // Rough estimate: 2 meals per kg
    } else {
      meals = donation.quantity.value;
      kg = meals / 2;
    }

    await Analytics.findOneAndUpdate(
      { date: today },
      {
        $inc: {
          mealsServed: meals,
          foodSavedKg: kg,
          co2SavedKg: kg * 2.5 // Rough estimate: 2.5kg CO2 per kg food saved
        },
        $addToSet: {
          activeDonors: donation.donor,
          activeVolunteers: donation.volunteer
        }
      },
      { upsert: true, new: true }
    );

    // Update user stats for leaderboards
    await User.findByIdAndUpdate(donation.donor, { $inc: { totalDonationsMade: 1 } });
    if (donation.volunteer) {
      await User.findByIdAndUpdate(donation.volunteer, { $inc: { totalDeliveries: 1 } });
    }

    // Notify donor and volunteer about verification
    if (req.io) {
      await notifyDonor(
        req.io,
        donation.donor._id,
        'Delivery Verified',
        `Your donation "${donation.title}" has been successfully delivered and verified`,
        donation._id
      );

      if (donation.volunteer) {
        await notifyVolunteer(
          req.io,
          donation.volunteer._id,
          'Delivery Verified',
          `Delivery of "${donation.title}" has been verified. Thank you!`,
          donation._id
        );
      }
    }

    res.json({ success: true, data: donation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

