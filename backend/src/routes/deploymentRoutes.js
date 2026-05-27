const express = require('express');
const {
  getAllDeployments,
  getDeploymentById,
  createDeployment,
  updateDeployment,
  deleteDeployment,
  getStats,
  getStableDeployments,
  getCurrentDeployment,
  rollbackDeployment,
} = require('../controllers/deploymentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');

const router = express.Router();

// ── Read-only endpoints ────────────────────────────────────────────────────────
router.get('/',         getAllDeployments);
router.get('/stats',    getStats);
router.get('/stable',   getStableDeployments);    // GET /api/deployments/stable
router.get('/current',  getCurrentDeployment);    // GET /api/deployments/current
router.get('/:id',      getDeploymentById);

// ── Protected write endpoints ─────────────────────────────────────────────────
router.post(
  '/',
  protect,
  validateBody(['environment', 'version', 'commit_sha']),
  createDeployment
);

router.post(
  '/rollback/:version',
  protect,
  rollbackDeployment                              // POST /api/deployments/rollback/:version
);

router.put('/:id',  protect, updateDeployment);

// ── Admin-only endpoints ──────────────────────────────────────────────────────
router.delete('/:id', protect, authorize('admin'), deleteDeployment);

module.exports = router;
