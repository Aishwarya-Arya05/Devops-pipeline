const bg = require('../services/blueGreenService');

// GET /api/environments
const getEnvironments = (req, res) => {
  res.json({ success: true, data: bg.getEnvironments() });
};

// POST /api/environments/green/start  { version }
const deployGreen = async (req, res, next) => {
  try {
    const version = req.body.version || 'v1.0.2';
    const io = req.app.get('io');
    // fire-and-forget: response returns immediately, simulation runs in background
    bg.deployToGreen(io, version).catch(console.error);
    res.json({ success: true, message: `Green deployment of ${version} initiated` });
  } catch (err) { next(err); }
};

// POST /api/environments/health
const healthCheck = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    bg.runHealthChecks(io).catch(console.error);
    res.json({ success: true, message: 'Health check sequence initiated' });
  } catch (err) { next(err); }
};

// POST /api/environments/traffic  { greenPercent: 0-100 }
const shiftTraffic = async (req, res, next) => {
  try {
    const greenPercent = Math.min(100, Math.max(0, parseInt(req.body.greenPercent) || 0));
    const io = req.app.get('io');
    await bg.switchTraffic(io, greenPercent);
    res.json({ success: true, message: `Traffic shifted — Green: ${greenPercent}% Blue: ${100 - greenPercent}%` });
  } catch (err) { next(err); }
};

// POST /api/environments/promote
const promote = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    bg.promoteGreen(io).catch(console.error);
    res.json({ success: true, message: 'Promotion sequence initiated' });
  } catch (err) { next(err); }
};

// POST /api/environments/revert
const revert = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    await bg.revertToBlue(io);
    res.json({ success: true, message: 'Reverted to Blue' });
  } catch (err) { next(err); }
};

module.exports = { getEnvironments, deployGreen, healthCheck, shiftTraffic, promote, revert };
