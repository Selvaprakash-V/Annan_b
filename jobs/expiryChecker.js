const Donation = require('../models/Donation');

/**
 * Simple expiry checker job.
 * Finds donations that have passed expiryTime and are still in active states,
 * marks them as 'expired' and emits a simple log or notification hook.
 */
async function runExpiryCheck(io) {
  try {
    const now = new Date();
    const expired = await Donation.updateMany(
      {
        expiryTime: { $lte: now },
        status: { $in: ['posted', 'accepted', 'assigned'] },
        isDeleted: false
      },
      {
        $set: { status: 'expired' }
      }
    );

    if (expired.modifiedCount > 0) {
      console.log(`expiryChecker: marked ${expired.modifiedCount} donations as expired`);
      if (io) {
        io.emit('donations_expired');
      }
    }
  } catch (err) {
    console.error('expiryChecker error:', err);
  }
}

module.exports = { runExpiryCheck };
