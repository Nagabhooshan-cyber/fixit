const express  = require('express');
const router   = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const {
  getProviders, getProvider, updateProfile,
  getMyProfile, getRecommendations, uploadDocument, getSettlementPreview
} = require('../controllers/provider.controller');

router.get('/',                   getProviders);
router.get('/recommendations',    getRecommendations);
router.get('/me',                 protect, authorize('provider'), getMyProfile);
router.get('/settlement-preview', protect, authorize('provider'), getSettlementPreview);
router.put('/profile',            protect, authorize('provider'), updateProfile);
router.post('/upload-document',   protect, authorize('provider'), uploadDocument);
router.get('/:id',                getProvider);

module.exports = router;
