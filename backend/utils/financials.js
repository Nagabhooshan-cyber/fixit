const Booking = require('../models/Booking.model');
const AppRevenue = require('../models/AppRevenue.model');
const { calculateBookingPricing } = require('./pricing');

const getCorrectAppRevenue = async () => {
  const bookings = await Booking.find({
    $or: [
      { status: 'completed' },
      { providerPenalty: { $gt: 0 } },
      { cancellationPenalty: { $gt: 0 } },
    ],
  }).select('status paymentMode platformFee providerPenalty cancellationPenalty');

  return bookings.reduce((totals, booking) => {
    const pricing = calculateBookingPricing(booking.amount, booking.paymentMode);
    if (booking.status === 'completed' && booking.paymentMode === 'upfront') {
      totals.platformFeeUpfront += pricing.platformFee;
    }
    if (booking.status === 'completed' && booking.paymentMode === 'post_service') {
      totals.platformFeeDirect += pricing.platformFee;
    }
    totals.penaltyRevenue += booking.providerPenalty || 0;
    totals.cancellationRevenue += booking.cancellationPenalty || 0;
    return totals;
  }, {
    platformFeeUpfront: 0,
    platformFeeDirect: 0,
    penaltyRevenue: 0,
    cancellationRevenue: 0,
  });
};

const syncAppRevenue = async () => {
  const revenue = await getCorrectAppRevenue();
  await AppRevenue.findOneAndUpdate({}, revenue, { upsert: true, new: true });
  return revenue;
};

const getProviderLedger = async (provider) => {
  const bookings = await Booking.find({
    provider: provider._id,
    $or: [
      {
        status: 'completed',
        ...(provider.lastSettledAt ? { completedAt: { $gt: provider.lastSettledAt } } : {}),
      },
      {
        providerPenalty: { $gt: 0 },
        ...(provider.lastSettledAt ? { updatedAt: { $gt: provider.lastSettledAt } } : {}),
      },
    ],
  }).select('status paymentMode amount platformFee providerPenalty completedAt updatedAt');

  return bookings.reduce((ledger, booking) => {
    if (booking.status === 'completed' && booking.paymentMode === 'upfront') {
      ledger.upfrontEarnings += booking.amount || 0;
    }
    if (booking.status === 'completed' && booking.paymentMode === 'post_service') {
      const pricing = calculateBookingPricing(booking.amount, booking.paymentMode);
      const fee = booking.platformFee || pricing.platformFee || 0;
      ledger.directEarnings += (booking.amount || 0) + fee;
      ledger.platformFeesOwed += fee;
    }
    ledger.penaltyDeductions += booking.providerPenalty || 0;
    return ledger;
  }, {
    upfrontEarnings: 0,
    directEarnings: 0,
    platformFeesOwed: 0,
    penaltyDeductions: 0,
  });
};

const getProviderLifetimeStats = async (provider) => {
  const bookings = await Booking.find({
    provider: provider._id,
    status: 'completed',
  }).select('amount completedAt updatedAt');

  const now = new Date();
  const totalEarnings = bookings.reduce((sum, booking) => sum + (booking.amount || 0), 0);
  const thisMonthEarnings = bookings
    .filter(booking => {
      const date = new Date(booking.completedAt || booking.updatedAt);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    })
    .reduce((sum, booking) => sum + (booking.amount || 0), 0);
  const completedJobs = bookings.length;
  const averageEarning = completedJobs > 0 ? Math.round(totalEarnings / completedJobs) : 0;

  return {
    totalEarnings,
    thisMonthEarnings,
    completedJobs,
    averageEarning,
  };
};

const withProviderLedger = async (provider) => {
  const plain = provider.toObject ? provider.toObject() : provider;
  const [ledger, lifetimeStats] = await Promise.all([
    getProviderLedger(provider),
    getProviderLifetimeStats(provider),
  ]);
  return { ...plain, ...ledger, ...lifetimeStats };
};

module.exports = {
  getCorrectAppRevenue,
  syncAppRevenue,
  getProviderLedger,
  getProviderLifetimeStats,
  withProviderLedger,
};
