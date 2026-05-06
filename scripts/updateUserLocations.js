require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const updateUserLocations = async () => {
  try {
    await connectDB();
    console.log('🔄 Updating user locations...');
    
    // Find all users with address coordinates but no location
    const users = await User.find({
      'address.coordinates.lat': { $exists: true },
      'address.coordinates.lng': { $exists: true }
    });

    console.log(`Found ${users.length} users to update`);

    let updated = 0;
    for (const user of users) {
      if (user.address && user.address.coordinates && user.address.coordinates.lat && user.address.coordinates.lng) {
        user.location = {
          type: 'Point',
          coordinates: [user.address.coordinates.lng, user.address.coordinates.lat]
        };
        await user.save({ validateBeforeSave: false });
        console.log(`✅ Updated ${user.name} (${user.organizationName || user.role})`);
        updated++;
      }
    }

    console.log(`\n🎉 Successfully updated ${updated} users with location data`);
    
    // Verify the updates
    const receivers = await User.find({ 
      role: 'receiver',
      verified: true,
      location: { $exists: true }
    }).select('name organizationName organizationType location');
    
    console.log('\n📍 Receiver Organizations with Locations:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    receivers.forEach(org => {
      console.log(`${org.organizationName} (${org.organizationType})`);
      console.log(`  Coordinates: [${org.location.coordinates[1]}, ${org.location.coordinates[0]}]`);
    });
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating locations:', error);
    process.exit(1);
  }
};

updateUserLocations();
