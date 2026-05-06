const cron = require('node-cron');
const Donation = require('../models/Donation');
const logger = require('./logger');

const initJobs = (io) => {
    // Every hour: Check for expired donations
    cron.schedule('0 * * * *', async () => {
        logger.info('Running cron job: Checking for expired donations');
        try {
            const now = new Date();
            const result = await Donation.updateMany(
                {
                    status: 'posted',
                    expiryTime: { $lt: now },
                    isDeleted: false
                },
                {
                    $set: { status: 'expired' }
                }
            );
            logger.info(`Expired ${result.modifiedCount} donations`);
            if (io && result.modifiedCount > 0) io.emit('donations_expired', { count: result.modifiedCount });
        } catch (error) {
            logger.error('Error in expiry cron job:', error);
        }
    });

    // Every 30 minutes: Check for stale assignments (accepted but not picked up for > 6 hours)
    cron.schedule('*/30 * * * *', async () => {
        logger.info('Running cron job: Checking for stale assignments');
        try {
            const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
            const result = await Donation.updateMany(
                {
                    status: 'accepted',
                    acceptedAt: { $lt: sixHoursAgo },
                    isDeleted: false
                },
                {
                    $set: {
                        status: 'posted',
                        receiver: null,
                        acceptedAt: null
                    }
                }
            );
            logger.info(`Reset ${result.modifiedCount} stale assignments`);
            if (io && result.modifiedCount > 0) io.emit('assignments_reopened', { count: result.modifiedCount });
        } catch (error) {
            logger.error('Error in stale assignment cron job:', error);
        }
    });
};

module.exports = initJobs;
