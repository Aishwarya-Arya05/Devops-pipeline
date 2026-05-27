const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  getEnvironments,
  deployGreen,
  healthCheck,
  shiftTraffic,
  promote,
  revert,
} = require('../controllers/blueGreenController');

const router = express.Router();

router.get('/',                  getEnvironments);       // GET  /api/environments
router.post('/green/start',      protect, deployGreen);  // POST /api/environments/green/start
router.post('/health',           protect, healthCheck);  // POST /api/environments/health
router.post('/traffic',          protect, shiftTraffic); // POST /api/environments/traffic
router.post('/promote',          protect, promote);      // POST /api/environments/promote
router.post('/revert',           protect, revert);       // POST /api/environments/revert

module.exports = router;
