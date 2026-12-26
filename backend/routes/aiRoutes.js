const express = require('express');
const multer = require('multer');
const {
  getStatus,
  recognizeFood,
  estimateNutrition,
  recalculate,
  searchFoodDb,
  getScanHistory,
  saveScanAsMeal,
  getCoachHistory,
  sendCoachMessage,
  clearCoachHistory,
} = require('../controllers/aiController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith('image/')) {
      const err = new Error('Only image files (JPG, PNG, WEBP, HEIC) are allowed.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

// Public capability status
router.get('/status', getStatus);
router.get('/foods', searchFoodDb);

// Protected AI endpoints
router.use(protect);
router.post('/recognize', upload.single('image'), recognizeFood);
router.post('/estimate-nutrition', estimateNutrition);
router.post('/recalculate', recalculate);
router.get('/scans', getScanHistory);
router.post('/scans/:id/save-meal', saveScanAsMeal);
router.get('/coach/history', getCoachHistory);
router.post('/coach/chat', sendCoachMessage);
router.delete('/coach/history', clearCoachHistory);

module.exports = router;
