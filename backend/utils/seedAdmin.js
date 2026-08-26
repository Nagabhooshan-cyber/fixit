const path     = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User     = require('../models/User.model');

const seedAdmin = async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();

  if (!adminEmail || !adminPassword) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in the environment before seeding an admin account.');
    process.exit(1);
  }

  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    console.log('Admin already exists:', existing.email);
    process.exit(0);
  }

  await User.create({
    name:            'FixIt Admin',
    email:           adminEmail,
    password:        adminPassword,
    role:            'admin',
    isEmailVerified: true,
    isActive:        true,
  });

  console.log(`Admin created: ${adminEmail}`);
  process.exit(0);
};

seedAdmin().catch(err => { console.error(err); process.exit(1); });
