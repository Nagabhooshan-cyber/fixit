const path     = require('path');
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const morgan   = require('morgan');
const http     = require('http');
const { Server } = require('socket.io');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app    = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
].filter(Boolean);

const io = new Server(server, {
  cors: { origin: allowedOrigins, methods: ['GET','POST'] }
});

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '10mb' })); // allow base64 doc uploads
app.use(morgan('dev'));

app.use('/api/auth',      require('./routes/auth.routes'));
app.use('/api/users',     require('./routes/user.routes'));
app.use('/api/providers', require('./routes/provider.routes'));
app.use('/api/bookings',  require('./routes/booking.routes'));
app.use('/api/reviews',   require('./routes/review.routes'));
app.use('/api/payments',  require('./routes/payment.routes'));
app.use('/api/chat',      require('./routes/chat.routes'));
app.use('/api/admin',     require('./routes/admin.routes'));
app.use('/api/settings',  require('./routes/settings.routes'));
app.use('/api/services',  require('./routes/services.routes'));

app.get('/', (req, res) => res.json({ message: 'FixIt API running ✅' }));

require('./utils/socket')(io);

mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000,
})
  .then(async () => {
    console.log('✅ MongoDB connected');
    
    const adminEmail = process.env.ADMIN_EMAIL?.trim();
    const adminPassword = process.env.ADMIN_PASSWORD?.trim();

    // Seed/Update support settings from environment
    const Settings = require('./models/Settings.model');
    let settingsDoc = await Settings.findOne();
    if (!settingsDoc) {
      await Settings.create({
        supportEmail: adminEmail || '',
        contactEmail: adminEmail || '',
      });
      console.log('⚙️ Default settings initialized from environment');
    } else {
      settingsDoc.supportEmail = adminEmail || settingsDoc.supportEmail || '';
      settingsDoc.contactEmail = adminEmail || settingsDoc.contactEmail || '';
      await settingsDoc.save();
      console.log('⚙️ Existing settings updated from environment');
    }

    // Seed Admin User
    const User = require('./models/User.model');
    if (adminEmail && adminPassword) {
      const adminExists = await User.findOne({ email: adminEmail });
      if (!adminExists) {
        await User.create({
          name: 'Admin',
          email: adminEmail,
          password: adminPassword,
          role: 'admin',
          isEmailVerified: true,
        });
        console.log(`🛡️ Admin user seeded: ${adminEmail}`);
      } else {
        console.log(`🛡️ Admin user already exists: ${adminEmail}`);
      }
    } else {
      console.warn('⚠️ ADMIN_EMAIL/ADMIN_PASSWORD are not set in the environment. Admin account not seeded.');
    }

    // Seed Default Service Categories
    const ServiceCategory = require('./models/ServiceCategory.model');
    const serviceCount = await ServiceCategory.countDocuments();
    if (serviceCount === 0) {
      const defaultCategories = [
        { name: 'plumber', displayName: 'Plumber', icon: '🔧', subServices: [{ name: 'Tap Repair', defaultPrice: 150 }, { name: 'Pipe Fixing', defaultPrice: 300 }] },
        { name: 'electrician', displayName: 'Electrician', icon: '⚡', subServices: [{ name: 'Fan Repair', defaultPrice: 200 }, { name: 'Switch Repair', defaultPrice: 100 }] },
        { name: 'carpenter', displayName: 'Carpenter', icon: '🪚', subServices: [{ name: 'Furniture Assembly', defaultPrice: 400 }, { name: 'Door Repair', defaultPrice: 250 }] },
        { name: 'cleaner', displayName: 'Cleaner', icon: '🧹', subServices: [{ name: 'Deep Cleaning', defaultPrice: 1000 }, { name: 'Sofa Cleaning', defaultPrice: 500 }] },
        { name: 'other', displayName: 'Other Services', icon: '🛠️', subServices: [] },
      ];
      await ServiceCategory.insertMany(defaultCategories);
      console.log('🛠️ Default Service Categories seeded');
    }

    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`🚀 FixIt server running on port ${PORT}`);
    });
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Run: taskkill /IM node.exe /F  then restart.`);
        process.exit(1);
      } else { throw err; }
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    console.error('Fix: Use mongodb:// direct string in .env, not mongodb+srv://');
    process.exit(1);
  });

module.exports = { io };
