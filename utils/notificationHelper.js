const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Create notification and emit socket event
 * @param {Object} io - Socket.io instance
 * @param {String} userId - User ID to notify
 * @param {Object} notificationData - Notification data
 */
const createNotification = async (io, userId, notificationData) => {
  try {
    const notification = await Notification.create({
      user: userId,
      ...notificationData
    });

    // Emit socket event to user's room
    if (io) {
      io.to(userId.toString()).emit('notification', notification);
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

/**
 * Notify all volunteers about new donation
 * @param {Object} io - Socket.io instance
 * @param {Object} donation - Donation object
 */
const notifyVolunteersNewDonation = async (io, donation) => {
  try {
    const volunteers = await User.find({ role: 'volunteer', blocked: false }).select('_id');
    
    // Prepare location data for the notification
    const locationData = donation.pickupAddress?.liveLocation?.coordinates 
      ? {
          lat: donation.pickupAddress.liveLocation.coordinates[1],
          lng: donation.pickupAddress.liveLocation.coordinates[0]
        }
      : null;

    const notificationData = {
      type: 'donation',
      title: 'New Food Donation Available',
      message: `${donation.title} - ${donation.quantity.value} ${donation.quantity.unit} available in ${donation.pickupAddress.city}`,
      link: `/donation/${donation._id}`,
      data: { 
        donationId: donation._id,
        location: locationData,
        address: donation.pickupAddress
      }
    };

    const promises = volunteers.map(volunteer => 
      createNotification(io, volunteer._id, notificationData)
    );

    await Promise.all(promises);
  } catch (error) {
    console.error('Error notifying volunteers:', error);
  }
};

/**
 * Notify all receivers (organizations) about new donation
 * @param {Object} io - Socket.io instance
 * @param {Object} donation - Donation object
 */
const notifyReceiversNewDonation = async (io, donation) => {
  try {
    const receivers = await User.find({ role: 'receiver', blocked: false }).select('_id');
    
    // Prepare location data for the notification
    const locationData = donation.pickupAddress?.liveLocation?.coordinates 
      ? {
          lat: donation.pickupAddress.liveLocation.coordinates[1],
          lng: donation.pickupAddress.liveLocation.coordinates[0]
        }
      : null;

    const notificationData = {
      type: 'donation',
      title: 'New Food Available',
      message: `${donation.title} - ${donation.quantity.value} ${donation.quantity.unit} available in ${donation.pickupAddress.city}. Click to view location.`,
      link: `/donation/${donation._id}`,
      data: { 
        donationId: donation._id,
        location: locationData,
        address: donation.pickupAddress
      }
    };

    const promises = receivers.map(receiver => 
      createNotification(io, receiver._id, notificationData)
    );

    await Promise.all(promises);
  } catch (error) {
    console.error('Error notifying receivers:', error);
  }
};

/**
 * Notify donor about donation status update
 * @param {Object} io - Socket.io instance
 * @param {String} donorId - Donor user ID
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {String} donationId - Donation ID
 */
const notifyDonor = async (io, donorId, title, message, donationId) => {
  const notificationData = {
    type: 'donation',
    title,
    message,
    link: `/donation/${donationId}`,
    data: { donationId }
  };

  await createNotification(io, donorId, notificationData);
};

/**
 * Notify receiver about assignment/delivery
 * @param {Object} io - Socket.io instance
 * @param {String} receiverId - Receiver user ID
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {String} donationId - Donation ID
 */
const notifyReceiver = async (io, receiverId, title, message, donationId) => {
  const notificationData = {
    type: 'delivery',
    title,
    message,
    link: `/donation/${donationId}`,
    data: { donationId }
  };

  await createNotification(io, receiverId, notificationData);
};

/**
 * Notify volunteer about assignment
 * @param {Object} io - Socket.io instance
 * @param {String} volunteerId - Volunteer user ID
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {String} donationId - Donation ID
 */
const notifyVolunteer = async (io, volunteerId, title, message, donationId) => {
  const notificationData = {
    type: 'assignment',
    title,
    message,
    link: `/donation/${donationId}`,
    data: { donationId }
  };

  await createNotification(io, volunteerId, notificationData);
};

module.exports = {
  createNotification,
  notifyVolunteersNewDonation,
  notifyReceiversNewDonation,
  notifyDonor,
  notifyReceiver,
  notifyVolunteer
};
