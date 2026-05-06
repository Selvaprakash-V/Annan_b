const Assignment = require('../models/Assignment');
const Donation = require('../models/Donation');

/**
 * Assignment timeout job.
 * Reopens assignments where volunteer didn't pick up within timeout.
 * Configurable timeout logic can be enhanced using urgency bands.
 */
async function runAssignmentTimeoutCheck(io) {
  try {
    // For simplicity: find assignments that are 'assigned' older than 30 minutes
    const cutoff = new Date(Date.now() - 30 * 60 * 1000);
    const timedOut = await Assignment.find({ status: 'assigned', createdAt: { $lte: cutoff } }).lean();

    for (const a of timedOut) {
      await Assignment.findByIdAndUpdate(a._id, { status: 'reopened' });
      await Donation.findByIdAndUpdate(a.donation, { $unset: { volunteer: '', assignment: '' }, status: 'accepted' });
      console.log(`assignmentTimeout: reopened assignment ${a._id}`);
      if (io) io.emit('assignment_reopened', { assignmentId: a._id, donationId: a.donation });
    }
  } catch (err) {
    console.error('assignmentTimeout error:', err);
  }
}

module.exports = { runAssignmentTimeoutCheck };
