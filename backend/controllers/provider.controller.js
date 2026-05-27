const Provider = require('../models/Provider.model');
const { buildNearbyQuery } = require('../utils/geocode');
const { getProviderSettlementData, generateSettlementPdfBuffer } = require('../utils/settlement');
const { withProviderLedger } = require('../utils/financials');

const getFirebaseStorage = () => {
  const { storage } = require('../config/firebase');
  return storage;
};

const getProviders = async (req, res) => {
  try {
    const { service, lat, lon, radius = 10000, minRating = 0, sort = 'rating' } = req.query;
    let query = { isVerified: true, isAvailable: true };
    if (service) query['services.type'] = service;
    if (parseFloat(minRating) > 0) query.rating = { $gte: parseFloat(minRating) };
    if (lat && lon) query = { ...query, ...buildNearbyQuery(parseFloat(lon), parseFloat(lat), parseInt(radius)) };

    const sortMap = {
      rating:     { rating: -1 },
      price_low:  { 'services.0.price': 1 },
      price_high: { 'services.0.price': -1 },
      reviews:    { totalReviews: -1 },
    };

    const providers = await Provider.find(query)
      .populate('user', 'name avatar phone')
      .sort(sortMap[sort] || { rating: -1 })
      .limit(20);

    res.json({ providers, count: providers.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getRecommendations = async (req, res) => {
  try {
    const { lat, lon, service } = req.query;
    let query = { isVerified: true, isAvailable: true, rating: { $gte: 3.5 } };
    if (service) query['services.type'] = service;
    if (lat && lon) query = { ...query, ...buildNearbyQuery(parseFloat(lon), parseFloat(lat), 15000) };

    const providers = await Provider.find(query)
      .populate('user', 'name avatar')
      .sort({ rating: -1, totalReviews: -1 })
      .limit(5);

    res.json({ recommendations: providers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getMyProfile = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id })
      .populate('user', 'name avatar phone email');
    if (!provider) return res.status(404).json({ message: 'Provider profile not found' });
    res.json({ provider: await withProviderLedger(provider) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getProvider = async (req, res) => {
  try {
    const provider = await Provider.findById(req.params.id)
      .populate('user', 'name avatar phone email');
    if (!provider) return res.status(404).json({ message: 'Provider not found' });
    res.json({ provider });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { services, bio, experience, isAvailable, location } = req.body;
    const provider = await Provider.findOneAndUpdate(
      { user: req.user._id },
      { services, bio, experience, isAvailable, location },
      { new: true, upsert: true }
    ).populate('user', 'name avatar');
    res.json({ provider });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const uploadDocument = async (req, res) => {
  try {
    const { documentName, fileBase64, mimeType } = req.body;
    if (!fileBase64) return res.status(400).json({ message: 'No file provided' });

    let url;
    const storage = getFirebaseStorage();

    if (storage) {
      // Firebase Storage available — upload there
      try {
        const bucket   = storage.bucket();
        const fileName = `documents/${req.user._id}/${Date.now()}_${documentName}`;
        const file     = bucket.file(fileName);
        const buffer   = Buffer.from(fileBase64, 'base64');
        await file.save(buffer, { metadata: { contentType: mimeType } });
        await file.makePublic();
        url = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
      } catch (fbErr) {
        console.warn('⚠️  Firebase upload failed, using base64 fallback:', fbErr.message);
        url = `data:${mimeType};base64,${fileBase64}`;
      }
    } else {
      // No Firebase — store as base64 data URL directly in MongoDB
      url = `data:${mimeType};base64,${fileBase64}`;
    }

    const provider = await Provider.findOneAndUpdate(
      { user: req.user._id },
      { $push: { documents: { name: documentName, url } } },
      { new: true, upsert: true }
    );

    res.json({ message: 'Document uploaded successfully. Admin will verify you shortly.', url, provider });
  } catch (err) {
    console.error('uploadDocument error:', err);
    res.status(500).json({ message: err.message });
  }
};

const getSettlementPreview = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).populate('user', 'name email');
    if (!provider) return res.status(404).json({ message: 'Provider profile not found' });

    const settlement = await getProviderSettlementData(provider);
    const pdfBuffer = await generateSettlementPdfBuffer(provider, settlement);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=settlement_preview_${provider._id}.pdf`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getProviders,
  getProvider,
  updateProfile,
  getMyProfile,
  getRecommendations,
  uploadDocument,
  getSettlementPreview,
};
