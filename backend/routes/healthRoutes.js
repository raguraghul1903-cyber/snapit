const express = require('express');
const { getDbState } = require('../config/db');
const { getAiStatus } = require('../services/aiService');

const router = express.Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'SNAPIT Backend API',
    version: '2.0.0',
    phases: {
      phase1: 'completed',
      phase2: 'completed',
      phase3: 'completed',
      phase4: 'completed',
      phase5: 'completed',
    },
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database: getDbState(),
    ai: getAiStatus(),
  });
});

module.exports = router;
