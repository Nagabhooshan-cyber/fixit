const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const morgan   = require('morgan');
const http     = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app    = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL, methods: ['GET','POST'] }
});

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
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
    
    // Seed/Update Settings to default to admin@fixit.com
    const Settings = require('./models/Settings.model');
    let settingsDoc = await Settings.findOne();
    if (!settingsDoc) {
      await Settings.create({
        supportEmail: 'admin@fixit.com',
        contactEmail: 'admin@fixit.com',
      });
      console.log('⚙️ Default settings initialized with admin@fixit.com');
    } else {
      settingsDoc.supportEmail = 'admin@fixit.com';
      settingsDoc.contactEmail = 'admin@fixit.com';
      await settingsDoc.save();
      console.log('⚙️ Existing settings updated to admin@fixit.com');
    }

    // Seed Admin User
    const User = require('./models/User.model');
    const adminExists = await User.findOne({ email: 'admin@fixit.com' });
    if (!adminExists) {
      await User.create({
        name: 'Admin',
        email: 'admin@fixit.com',
        password: 'Admin@123',
        role: 'admin',
        isEmailVerified: true,
      });
      console.log('🛡️ Admin user seeded: admin@fixit.com');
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
