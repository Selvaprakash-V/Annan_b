/**
 * scripts/fixInvalidGeo.js
 * - Connects to MongoDB using process.env.MONGODB_URI
 * - Finds donations with a liveLocation that is missing coordinates or has malformed coordinates
 * - Unsets `pickupAddress.liveLocation` on those documents (recommended safe fix)
 *
 * Usage: from project root
 *   cd backend
 *   node scripts/fixInvalidGeo.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Donation = require('../models/Donation');

async function run() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set in environment. Please set backend/.env or process.env.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });

  console.log('Connected to MongoDB');

  const query = {
    "pickupAddress.liveLocation": { $exists: true },
    $or: [
      { "pickupAddress.liveLocation.coordinates": { $exists: false } },
      { "pickupAddress.liveLocation.coordinates": { $type: 'null' } },
      { "pickupAddress.liveLocation.coordinates.1": { $exists: false } }
    ]
  };

  const docs = await Donation.find(query).select('_id pickupAddress').lean();
  console.log(`Found ${docs.length} donations with invalid liveLocation`);

  if (docs.length === 0) {
    await mongoose.disconnect();
    process.exit(0);
  }

  // Option A: Unset the liveLocation field (recommended)
  const res = await Donation.updateMany(query, { $unset: { 'pickupAddress.liveLocation': '' } });
  console.log('Updated documents:', res.modifiedCount || res.nModified || res.modified || 0);

  // Optional: print sample _ids for review
  console.log('Sample fixed document ids:', docs.slice(0, 10).map(d => d._id.toString()));

  await mongoose.disconnect();
  console.log('Done.');
}

run().catch(err => {
  console.error('Error in fixInvalidGeo:', err);
  process.exit(1);
});
