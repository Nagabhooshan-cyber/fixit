const PDFDocument = require('pdfkit');
const Booking = require('../models/Booking.model');
const { getProviderLedger } = require('./financials');
const { calculateBookingPricing } = require('./pricing');

const money = (value = 0) => `INR ${Number(value || 0).toLocaleString('en-IN')}`;

const getProviderSettlementData = async (provider) => {
  const sinceFilter = provider.lastSettledAt ? { completedAt: { $gt: provider.lastSettledAt } } : {};

  const [upfrontJobs, directJobs] = await Promise.all([
    Booking.find({
      provider: provider._id,
      paymentMode: 'upfront',
      status: 'completed',
      ...sinceFilter,
    }).select('_id subService service amount platformFee completedAt'),
    Booking.find({
      provider: provider._id,
      paymentMode: 'post_service',
      status: 'completed',
      ...sinceFilter,
    }).select('_id subService service amount platformFee completedAt'),
  ]);

  const ledger = await getProviderLedger(provider);
  const upfrontEarnings = ledger.upfrontEarnings;
  const directEarnings = ledger.directEarnings;
  const platformFeesOwed = ledger.platformFeesOwed;
  const penaltyDeductions = ledger.penaltyDeductions;
  const netPayout = upfrontEarnings - penaltyDeductions - platformFeesOwed;

  return {
    upfrontJobs,
    directJobs,
    upfrontEarnings,
    directEarnings,
    platformFeesOwed,
    penaltyDeductions,
    netPayout,
    periodStart: provider.lastSettledAt || null,
    periodEnd: new Date(),
  };
};

const drawJobsTable = (doc, title, jobs, columns, startY) => {
  let y = startY;
  doc.fontSize(13).font('Helvetica-Bold').fillColor('#111').text(title, 50, y);
  y += 22;
  doc.fontSize(9).font('Helvetica-Bold').fillColor('#666');
  columns.forEach(col => doc.text(col.label, col.x, y, col.options || {}));
  doc.moveTo(50, y + 14).lineTo(545, y + 14).strokeColor('#E5E7EB').lineWidth(1).stroke();
  y += 22;

  doc.font('Helvetica').fillColor('#111');
  if (!jobs.length) {
    doc.fillColor('#777').text('No jobs in this settlement period.', 50, y);
    return y + 24;
  }

  jobs.forEach(job => {
    if (y > 720) {
      doc.addPage();
      y = 50;
    }
    columns.forEach(col => doc.text(col.value(job), col.x, y, col.options || {}));
    y += 18;
  });

  return y + 10;
};

const generateSettlementPdfBuffer = async (provider, data) => new Promise((resolve, reject) => {
  const doc = new PDFDocument({ margin: 50 });
  const chunks = [];

  doc.on('data', chunk => chunks.push(chunk));
  doc.on('end', () => resolve(Buffer.concat(chunks)));
  doc.on('error', reject);

  doc.fontSize(22).font('Helvetica-Bold').fillColor('#111').text('FixIt Platform');
  doc.fontSize(11).font('Helvetica').fillColor('#666').text('Provider Earnings Settlement');
  doc.moveDown(0.8);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#FF4500').lineWidth(2).stroke();
  doc.moveDown();

  doc.fontSize(12).font('Helvetica-Bold').fillColor('#111').text('Provider Details');
  doc.fontSize(10).font('Helvetica').fillColor('#333');
  doc.text(`Name: ${provider.user?.name || 'Provider'}`);
  doc.text(`Email: ${provider.user?.email || 'N/A'}`);
  doc.text(`Settlement Date: ${data.periodEnd.toLocaleDateString('en-IN')}`);
  doc.text(`Period Start: ${data.periodStart ? data.periodStart.toLocaleDateString('en-IN') : 'Beginning'}`);

  let y = doc.y + 24;
  y = drawJobsTable(doc, 'Upfront Jobs', data.upfrontJobs, [
    { label: 'Booking ID', x: 50, value: b => b._id.toString().slice(-8).toUpperCase() },
    { label: 'Service', x: 145, value: b => b.subService || b.service, options: { width: 150 } },
    { label: 'Completed', x: 320, value: b => b.completedAt ? new Date(b.completedAt).toLocaleDateString('en-IN') : '-' },
    { label: 'Amount', x: 455, value: b => money(b.amount), options: { width: 90, align: 'right' } },
  ], y);

  y = drawJobsTable(doc, 'Post-Service Jobs', data.directJobs, [
    { label: 'Booking ID', x: 50, value: b => b._id.toString().slice(-8).toUpperCase() },
    { label: 'Service', x: 145, value: b => b.subService || b.service, options: { width: 150 } },
    { label: 'Base', x: 350, value: b => money(b.amount), options: { width: 80, align: 'right' } },
    { label: '5% Fee', x: 455, value: b => money(calculateBookingPricing(b.amount, 'post_service').platformFee), options: { width: 90, align: 'right' } },
  ], y);

  if (y > 650) {
    doc.addPage();
    y = 50;
  }

  doc.moveTo(50, y).lineTo(545, y).strokeColor('#FF4500').lineWidth(1).stroke();
  y += 16;
  doc.fontSize(11).font('Helvetica').fillColor('#111');
  doc.text('Upfront earnings', 50, y).text(money(data.upfrontEarnings), 430, y, { width: 115, align: 'right' });
  y += 18;
  doc.text('Provider rejection penalties', 50, y).fillColor('#B91C1C').text(`- ${money(data.penaltyDeductions)}`, 430, y, { width: 115, align: 'right' });
  y += 18;
  doc.fillColor('#111').text('Post-service other fees owed', 50, y).fillColor('#B91C1C').text(`- ${money(data.platformFeesOwed)}`, 430, y, { width: 115, align: 'right' });
  y += 24;
  doc.fillColor('#111').fontSize(14).font('Helvetica-Bold').text('Net Transfer Amount', 50, y).text(money(data.netPayout), 400, y, { width: 145, align: 'right' });

  doc.end();
});

module.exports = { getProviderSettlementData, generateSettlementPdfBuffer };
