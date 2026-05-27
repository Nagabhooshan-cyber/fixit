require('dotenv').config();
const mongoose = require('mongoose');
const User     = require('../models/User.model');

const seedAdmin = async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

  const existing = await User.findOne({ email: 'admin@fixit.com' });
  if (existing) {
    console.log('Admin already exists:', existing.email);
    process.exit(0);
  }

  await User.create({
    name:            'FixIt Admin',
    email:           'admin@fixit.com',
    password:        'Admin@123',
    role:            'admin',
    isEmailVerified: true,
    isActive:        true,
  });

  console.log('Admin created: admin@fixit.com / Admin@123');
  process.exit(0);
};

seedAdmin().catch(err => { console.error(err); process.exit(1); });
