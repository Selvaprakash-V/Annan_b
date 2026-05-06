require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Listing = require('../models/Listing');
const Donation = require('../models/Donation');
const NGO = require('../models/NGO');
const Volunteer = require('../models/Volunteer');

const seedData = async () => {
  try {
    await connectDB();
    console.log('🔄 Clearing existing data...');
    
    // Clear existing data
    await User.deleteMany({});
    await Listing.deleteMany({});
    await Donation.deleteMany({});
    await NGO.deleteMany({});
    await Volunteer.deleteMany({});
    
    console.log('✅ Existing data cleared');
    console.log('🌱 Seeding database...');

    // Create Users
    const users = await User.create([
      {
        name: 'Admin User',
        email: 'admin@annam.com',
        password: 'admin123',
        phone: '+1234567890',
        role: 'admin',
        verified: true,
        address: {
          street: '123 Admin Street',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641001',
          coordinates: { lat: 11.0168, lng: 76.9558 }
        }
      },
      {
        name: 'Golden Palace Restaurant',
        email: 'donor1@annam.com',
        password: 'donor123',
        phone: '+91 98765 43210',
        role: 'donor',
        organizationName: 'Golden Palace Restaurant',
        organizationType: 'restaurant',
        verified: true,
        address: {
          street: 'RS Puram',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641002',
          coordinates: { lat: 11.0168, lng: 76.9558 }
        }
      },
      {
        name: 'Grand Banquet Hall',
        email: 'donor2@annam.com',
        password: 'donor123',
        phone: '+91 98765 43211',
        role: 'donor',
        organizationName: 'Grand Banquet Hall',
        organizationType: 'function_hall',
        verified: true,
        address: {
          street: 'Gandhipuram',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641012',
          coordinates: { lat: 11.0210, lng: 76.9635 }
        }
      },
      {
        name: 'Saraswathi Orphanage',
        email: 'orphanage1@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43212',
        role: 'receiver',
        organizationName: 'Saraswathi Orphanage',
        organizationType: 'orphanage',
        verified: true,
        address: {
          street: 'Peelamedu',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641004',
          coordinates: { lat: 11.0293, lng: 77.0046 }
        }
      },
      {
        name: 'Hope Children Home',
        email: 'orphanage2@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43213',
        role: 'receiver',
        organizationName: 'Hope Children Home',
        organizationType: 'orphanage',
        verified: true,
        address: {
          street: 'Saibaba Colony',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641011',
          coordinates: { lat: 11.0234, lng: 76.9725 }
        }
      },
      {
        name: 'Little Angels Orphanage',
        email: 'orphanage3@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43214',
        role: 'receiver',
        organizationName: 'Little Angels Orphanage',
        organizationType: 'orphanage',
        verified: true,
        address: {
          street: 'Singanallur',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641005',
          coordinates: { lat: 10.9876, lng: 77.0264 }
        }
      },
      {
        name: 'Golden Years Old Age Home',
        email: 'oldage1@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43215',
        role: 'receiver',
        organizationName: 'Golden Years Old Age Home',
        organizationType: 'old_age_home',
        verified: true,
        address: {
          street: 'Race Course',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641018',
          coordinates: { lat: 11.0041, lng: 76.9618 }
        }
      },
      {
        name: 'Peaceful Elders Home',
        email: 'oldage2@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43216',
        role: 'receiver',
        organizationName: 'Peaceful Elders Home',
        organizationType: 'old_age_home',
        verified: true,
        address: {
          street: 'Vadavalli',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641041',
          coordinates: { lat: 11.0245, lng: 76.9018 }
        }
      },
      {
        name: 'Sunset Senior Care',
        email: 'oldage3@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43217',
        role: 'receiver',
        organizationName: 'Sunset Senior Care',
        organizationType: 'old_age_home',
        verified: true,
        address: {
          street: 'Kuniyamuthur',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641008',
          coordinates: { lat: 10.9738, lng: 76.9509 }
        }
      },
      {
        name: 'St. Mary\'s School',
        email: 'school1@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43218',
        role: 'receiver',
        organizationName: 'St. Mary\'s School',
        organizationType: 'school',
        verified: true,
        address: {
          street: 'RS Puram',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641002',
          coordinates: { lat: 11.0145, lng: 76.9544 }
        }
      },
      {
        name: 'Government Primary School',
        email: 'school2@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43219',
        role: 'receiver',
        organizationName: 'Government Primary School',
        organizationType: 'school',
        verified: true,
        address: {
          street: 'Ganapathy',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641006',
          coordinates: { lat: 11.0510, lng: 77.0206 }
        }
      },
      {
        name: 'Bharathi Vidyalaya',
        email: 'school3@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43220',
        role: 'receiver',
        organizationName: 'Bharathi Vidyalaya',
        organizationType: 'school',
        verified: true,
        address: {
          street: 'Podanur',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641023',
          coordinates: { lat: 10.9965, lng: 76.9789 }
        }
      },
      {
        name: 'Hope Foundation NGO',
        email: 'ngo1@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43221',
        role: 'receiver',
        organizationName: 'Hope Foundation NGO',
        organizationType: 'ngo',
        verified: true,
        address: {
          street: 'Townhall',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641001',
          coordinates: { lat: 11.0051, lng: 76.9642 }
        }
      },
      {
        name: 'Helping Hands Shelter',
        email: 'shelter1@annam.com',
        password: 'receiver123',
        phone: '+91 98765 43222',
        role: 'receiver',
        organizationName: 'Helping Hands Shelter',
        organizationType: 'shelter',
        verified: true,
        address: {
          street: 'Ukkadam',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641001',
          coordinates: { lat: 10.9989, lng: 76.9713 }
        }
      },
      {
        name: 'John Volunteer',
        email: 'volunteer1@annam.com',
        password: 'volunteer123',
        phone: '+91 98765 43223',
        role: 'volunteer',
        verified: true,
        address: {
          street: 'Gandhipuram',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641012',
          coordinates: { lat: 11.0168, lng: 76.9673 }
        }
      },
      {
        name: 'Sarah Volunteer',
        email: 'volunteer2@annam.com',
        password: 'volunteer123',
        phone: '+91 98765 43224',
        role: 'volunteer',
        verified: true,
        address: {
          street: 'Saibaba Colony',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: '641011',
          coordinates: { lat: 11.0234, lng: 76.9725 }
        }
      }
    ]);

    console.log(`✅ Created ${users.length} users`);

    const [admin, donor1, donor2, orphanage1, orphanage2, orphanage3, oldage1, oldage2, oldage3, school1, school2, school3, ngo1, shelter1, volunteer1, volunteer2] = users;

    // Create Donations/Listings
    const donations = await Donation.create([
      {
        donor: donor1._id,
        title: 'Vegetable Biryani',
        description: 'Fresh vegetable biryani prepared for a wedding event. Contains rice, mixed vegetables, and aromatic spices.',
        category: 'veg',
        quantity: { value: 50, unit: 'people' },
        preparedTime: new Date(),
        expiryWindow: 6,
        pickupAddress: {
          street: donor1.address.street,
          city: donor1.address.city,
          state: donor1.address.state,
          pincode: donor1.address.pincode,
          liveLocation: {
            type: 'Point',
            coordinates: [donor1.address.coordinates.lng, donor1.address.coordinates.lat]
          }
        },
        status: 'posted',
        images: []
      },
      {
        donor: donor1._id,
        title: 'Chicken Curry with Rice',
        description: 'Delicious chicken curry with basmati rice. Freshly prepared today.',
        category: 'non-veg',
        quantity: { value: 30, unit: 'people' },
        preparedTime: new Date(),
        expiryWindow: 4,
        pickupAddress: {
          street: donor1.address.street,
          city: donor1.address.city,
          state: donor1.address.state,
          pincode: donor1.address.pincode,
          liveLocation: {
            type: 'Point',
            coordinates: [donor1.address.coordinates.lng, donor1.address.coordinates.lat]
          }
        },
        status: 'posted',
        images: []
      },
      {
        donor: donor2._id,
        title: 'Paneer Tikka & Naan',
        description: 'Leftover from corporate event. Paneer tikka with fresh naan bread.',
        category: 'veg',
        quantity: { value: 40, unit: 'people' },
        preparedTime: new Date(),
        expiryWindow: 5,
        pickupAddress: {
          street: donor2.address.street,
          city: donor2.address.city,
          state: donor2.address.state,
          pincode: donor2.address.pincode,
          liveLocation: {
            type: 'Point',
            coordinates: [donor2.address.coordinates.lng, donor2.address.coordinates.lat]
          }
        },
        status: 'accepted',
        receiver: orphanage1._id
      },
      {
        donor: donor2._id,
        title: 'Mixed Vegetable Curry',
        description: 'Surplus from wedding reception. Mixed vegetables in rich gravy.',
        category: 'veg',
        quantity: { value: 60, unit: 'people' },
        preparedTime: new Date(),
        expiryWindow: 8,
        pickupAddress: {
          street: donor2.address.street,
          city: donor2.address.city,
          state: donor2.address.state,
          pincode: donor2.address.pincode,
          liveLocation: {
            type: 'Point',
            coordinates: [donor2.address.coordinates.lng, donor2.address.coordinates.lat]
          }
        },
        status: 'assigned',
        receiver: oldage1._id,
        volunteer: volunteer1._id
      },
      {
        donor: donor1._id,
        title: 'Dal Makhani with Roti',
        description: 'Creamy dal makhani with fresh rotis. Perfect for dinner.',
        category: 'veg',
        quantity: { value: 45, unit: 'people' },
        preparedTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
        expiryWindow: 5,
        pickupAddress: {
          street: donor1.address.street,
          city: donor1.address.city,
          state: donor1.address.state,
          pincode: donor1.address.pincode,
          liveLocation: {
            type: 'Point',
            coordinates: [donor1.address.coordinates.lng, donor1.address.coordinates.lat]
          }
        },
        status: 'in_transit',
        receiver: school1._id,
        volunteer: volunteer2._id
      },
      {
        donor: donor2._id,
        title: 'Butter Chicken',
        description: 'Restaurant quality butter chicken with naan.',
        category: 'non-veg',
        quantity: { value: 35, unit: 'people' },
        preparedTime: new Date(Date.now() - 5 * 60 * 60 * 1000),
        expiryWindow: 4,
        pickupAddress: {
          street: donor2.address.street,
          city: donor2.address.city,
          state: donor2.address.state,
          pincode: donor2.address.pincode,
          liveLocation: {
            type: 'Point',
            coordinates: [donor2.address.coordinates.lng, donor2.address.coordinates.lat]
          }
        },
        status: 'delivered',
        receiver: orphanage2._id,
        volunteer: volunteer1._id,
        deliveredAt: new Date(Date.now() - 30 * 60 * 1000)
      }
    ]);

    console.log(`✅ Created ${donations.length} donations`);

    // Create NGO Applications
    const ngoApplications = await NGO.create([
      {
        organizationName: 'Community Care Foundation',
        contactPerson: 'Robert Johnson',
        email: 'care@foundation.org',
        phone: '+1234567897',
        registrationNumber: 'NGO-2024-001',
        address: '555 Community Road',
        city: 'Boston',
        state: 'MA',
        description: 'We serve underprivileged communities in the Boston area.',
        areasOfWork: ['Food Distribution', 'Hunger Relief'],
        status: 'pending'
      },
      {
        organizationName: 'Helping Hands Shelter',
        contactPerson: 'Emily Davis',
        email: 'info@helpinghands.org',
        phone: '+1234567898',
        registrationNumber: 'NGO-2024-002',
        address: '777 Shelter Avenue',
        city: 'Seattle',
        state: 'WA',
        description: 'Providing shelter and meals to homeless individuals.',
        areasOfWork: ['Food Distribution', 'Community Kitchen'],
        status: 'approved'
      }
    ]);

    console.log(`✅ Created ${ngoApplications.length} NGO applications`);

    // Create Volunteer Applications
    const volunteerApplications = await Volunteer.create([
      {
        name: 'Mike Delivery',
        email: 'mike@volunteer.com',
        phone: '+1234567899',
        city: 'Denver',
        state: 'CO',
        age: 28,
        availability: 'Weekdays',
        areaOfInterest: ['Food Distribution'],
        skills: ['Driving', 'Distribution'],
        experience: 'I have been volunteering for 2 years with local food banks.',
        motivation: 'I want to help reduce food waste and feed the hungry.',
        status: 'pending'
      },
      {
        name: 'Lisa Transport',
        email: 'lisa@volunteer.com',
        phone: '+1234567800',
        city: 'Portland',
        state: 'OR',
        age: 32,
        availability: 'Weekends',
        areaOfInterest: ['Food Distribution', 'Community Kitchen'],
        skills: ['Driving', 'Cooking'],
        experience: 'Experienced volunteer with 3 years of community service.',
        motivation: 'Passionate about helping communities in need.',
        status: 'approved'
      }
    ]);

    console.log(`✅ Created ${volunteerApplications.length} volunteer applications`);

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Admin:');
    console.log('  Email: admin@annam.com');
    console.log('  Password: admin123');
    console.log('\nDonor 1 (Restaurant):');
    console.log('  Email: donor1@annam.com');
    console.log('  Password: donor123');
    console.log('\nDonor 2 (Banquet Hall):');
    console.log('  Email: donor2@annam.com');
    console.log('  Password: donor123');
    console.log('\n🏠 ORPHANAGES:');
    console.log('  1. Saraswathi Orphanage - orphanage1@annam.com');
    console.log('  2. Hope Children Home - orphanage2@annam.com');
    console.log('  3. Little Angels Orphanage - orphanage3@annam.com');
    console.log('  Password: receiver123');
    console.log('\n👴 OLD AGE HOMES:');
    console.log('  1. Golden Years Old Age Home - oldage1@annam.com');
    console.log('  2. Peaceful Elders Home - oldage2@annam.com');
    console.log('  3. Sunset Senior Care - oldage3@annam.com');
    console.log('  Password: receiver123');
    console.log('\n🏫 SCHOOLS:');
    console.log('  1. St. Mary\'s School - school1@annam.com');
    console.log('  2. Government Primary School - school2@annam.com');
    console.log('  3. Bharathi Vidyalaya - school3@annam.com');
    console.log('  Password: receiver123');
    console.log('\n🤝 NGO:');
    console.log('  Email: ngo1@annam.com');
    console.log('  Password: receiver123');
    console.log('\n🏘️ SHELTER:');
    console.log('  Email: shelter1@annam.com');
    console.log('  Password: receiver123');
    console.log('\nVolunteer 1:');
    console.log('  Email: volunteer1@annam.com');
    console.log('  Password: volunteer123');
    console.log('\nVolunteer 2:');
    console.log('  Email: volunteer2@annam.com');
    console.log('  Password: volunteer123');
    console.log('\n📍 All locations are around Coimbatore, Tamil Nadu');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedData();
