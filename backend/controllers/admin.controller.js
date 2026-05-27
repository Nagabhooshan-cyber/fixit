const User       = require('../models/User.model');
const Provider   = require('../models/Provider.model');
const Booking    = require('../models/Booking.model');
const AppRevenue = require('../models/AppRevenue.model');
const CancellationPolicy = require('../models/CancellationPolicy.model');
const { generateToken } = require('../utils/jwt');
const { sendEmail } = require('../utils/email');
const { getProviderSettlementData, generateSettlementPdfBuffer } = require('../utils/settlement');
const { syncAppRevenue, withProviderLedger } = require('../utils/financials');

const recordCompletedBookingLedger = async (booking) => {
  const isUpfront = booking.paymentMode === 'upfront';
  const providerUpdate = isUpfront
    ? { $inc: { upfrontEarnings: booking.amount || 0 } }
    : { $inc: { directEarnings: booking.amount || 0, platformFeesOwed: booking.platformFee || 0 } };
  const revenueField = isUpfront ? 'platformFeeUpfront' : 'platformFeeDirect';

  await Promise.all([
    Provider.findByIdAndUpdate(booking.provider._id || booking.provider, providerUpdate),
    AppRevenue.findOneAndUpdate({}, { $inc: { [revenueField]: booking.platformFee || 0 } }, { upsert: true }),
  ]);
};

const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password)) || user.role !== 'admin')
      return res.status(401).json({ message: 'Invalid credentials or not an admin account' });
    const token = generateToken(user._id, user.role);
    res.json({ token, user: { _id:user._id, name:user.name, email:user.email, role:user.role } });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getStats = async (req, res) => {
  try {
    const [users, verifiedProviders, bookings, revenue] = await Promise.all([
      User.countDocuments({ role:'customer' }),
      Provider.countDocuments({ isVerified:true }),
      Booking.countDocuments(),
      Booking.aggregate([{ $match:{ paymentStatus:'paid' } }, { $group:{ _id:null, total:{ $sum:'$amount' } } }]),
    ]);
    const pending    = await Booking.countDocuments({ status:'pending' });
    const completed  = await Booking.countDocuments({ status:'completed' });
    const unverified = await Provider.countDocuments({ isVerified:false, status:{ $ne:'rejected' } });
    const rejected   = await Provider.countDocuments({ status:'rejected' });
    const appRevenue = await syncAppRevenue();
    
    res.json({ users, providers: verifiedProviders, bookings, pending, completed, unverified, rejected, revenue: revenue[0]?.total||0, appRevenue });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt:-1 });
    res.json({ users });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getProviders = async (req, res) => {
  try {
    const providers = await Provider.find()
      .populate('user','name email phone avatar')
      .sort({ createdAt:-1 });
    res.json({ providers: await Promise.all(providers.map(withProviderLedger)) });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const verifyProvider = async (req, res) => {
  try {
    const provider = await Provider.findByIdAndUpdate(
      req.params.id,
      { isVerified:true, status:'approved', verifiedAt:new Date() },
      { new:true }
    ).populate('user','name email');
    if (!provider) return res.status(404).json({ message:'Provider not found' });
    res.json({ message:`${provider.user.name} verified successfully`, provider });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const rejectProvider = async (req, res) => {
  try {
    const provider = await Provider.findByIdAndUpdate(
      req.params.id,
      { isVerified:false, status:'rejected' },
      { new:true }
    );
    res.json({ message:'Provider verification rejected', provider });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// GET /admin/bookings — with optional ?search= filter
const getBookings = async (req, res) => {
  try {
    const { search } = req.query;
    let bookings = await Booking.find()
      .populate('customer', 'name email phone')
      .populate({ path:'provider', populate:{ path:'user', select:'name email phone' } })
      .sort({ createdAt:-1 })
      .limit(200);

    if (search) {
      const q = search.toLowerCase();
      bookings = bookings.filter(b => {
        const customerName  = b.customer?.name?.toLowerCase() || '';
        const customerPhone = b.customer?.phone?.toLowerCase() || '';
        const bookingId     = b._id.toString().toLowerCase();
        return customerName.includes(q) || customerPhone.includes(q) || bookingId.includes(q);
      });
    }

    res.json({ bookings });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// GET /admin/bookings/:id — full single booking
const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate({ path:'provider', populate:{ path:'user', select:'name email phone' } });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json({ booking });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// PUT /admin/bookings/:id/status — admin force-sets status, no OTP required
const adminUpdateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const existing = await Booking.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Booking not found' });

    const wasCompleted = existing.status === 'completed';
    existing.status = status;
    if (status === 'completed' && !existing.completedAt) existing.completedAt = new Date();
    if (status === 'accepted' && !existing.acceptedAt) existing.acceptedAt = new Date();
    if (status === 'in_progress' && !existing.clockInTime) existing.clockInTime = new Date();
    await existing.save();

    const booking = await Booking.findById(existing._id)
      .populate('customer')
      .populate({ path:'provider', populate:{ path:'user' } });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // If admin marks completed, update earnings
    if (status === 'completed' && !wasCompleted) {
      await recordCompletedBookingLedger(booking);
    }

    res.json({ message: 'Booking status updated by admin', booking });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// POST /admin/providers/:id/settle — generate PDF and settle earnings
const settleProviderEarnings = async (req, res) => {
  try {
    const provider = await Provider.findById(req.params.id).populate('user', 'name email');
    if (!provider) return res.status(404).json({ message: 'Provider not found' });

    const settlement = await getProviderSettlementData(provider);
    const pdfBuffer = await generateSettlementPdfBuffer(provider, settlement);

    const filename = `settlement_${provider._id}.pdf`;
    if (req.query.preview === 'true') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
      return res.send(pdfBuffer);
    }

    const attachments = [{ filename, content: pdfBuffer, contentType: 'application/pdf' }];
    await Promise.all([
      provider.user?.email ? sendEmail({
        to: provider.user.email,
        subject: 'FixIt Provider Settlement Statement',
        html: `<p>Hi ${provider.user.name}, your settlement statement is attached.</p><p>Net transfer amount: INR ${settlement.netPayout.toLocaleString('en-IN')}</p>`,
        attachments,
      }) : Promise.resolve(),
      (process.env.ADMIN_EMAIL || process.env.EMAIL_USER) ? sendEmail({
        to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
        subject: `FixIt Settlement Statement - ${provider.user?.name || provider._id}`,
        html: `<p>Settlement statement attached.</p><p>Net transfer amount: INR ${settlement.netPayout.toLocaleString('en-IN')}</p>`,
        attachments,
      }) : Promise.resolve(),
    ]);

    // Reset provider balances after settlement
    await Provider.findByIdAndUpdate(provider._id, {
      lastSettledAt:     new Date(),
      upfrontEarnings:   0,
      directEarnings:    0,
      penaltyDeductions: 0,
      platformFeesOwed:  0,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(pdfBuffer);

  } catch (err) {
    if (!res.headersSent) res.status(500).json({ message: err.message });
  }
};

// GET /admin/app-revenue
const getAppRevenue = async (req, res) => {
  try {
    const revenue = await syncAppRevenue();
    res.json({ revenue });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// GET /admin/cancellation-policy
const getCancellationPolicy = async (req, res) => {
  try {
    const policy = await CancellationPolicy.findOne() || await CancellationPolicy.create({ freeCancelHours: 24, penaltyPercent: 50 });
    res.json({ policy });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// PUT /admin/cancellation-policy
const updateCancellationPolicy = async (req, res) => {
  try {
    const { freeCancelHours, penaltyPercent } = req.body;
    const policy = await CancellationPolicy.findOneAndUpdate(
      {},
      { freeCancelHours, penaltyPercent },
      { upsert: true, new: true }
    );
    res.json({ message: 'Cancellation policy updated', policy });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getUserDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    const bookings = await Booking.find({ customer: user._id })
      .populate({ path:'provider', populate:{ path:'user', select:'name email phone' } })
      .sort({ createdAt: -1 });
    res.json({ user, bookings });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getProviderDetails = async (req, res) => {
  try {
    const provider = await Provider.findById(req.params.id).populate('user', '-password');
    if (!provider) return res.status(404).json({ message: 'Provider not found' });
    const bookings = await Booking.find({ provider: provider._id })
      .populate('customer', 'name email phone')
      .sort({ createdAt: -1 });
    res.json({ provider: await withProviderLedger(provider), bookings });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const deleteProvider = async (req, res) => {
  try {
    const provider = await Provider.findById(req.params.id);
    if (!provider) return res.status(404).json({ message: 'Provider not found' });
    if (provider.user) {
      await User.findByIdAndDelete(provider.user);
    }
    await Provider.findByIdAndDelete(req.params.id);
    res.json({ message: 'Provider deleted successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json({ message: 'Booking deleted successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = {
  adminLogin, getStats, getUsers, getUserDetails, deleteUser,
  getProviders, getProviderDetails, verifyProvider, rejectProvider, deleteProvider,
  getBookings, getBookingById, adminUpdateBookingStatus, deleteBooking,
  settleProviderEarnings, getAppRevenue,
  getCancellationPolicy, updateCancellationPolicy,
};
