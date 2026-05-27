/**
 * blueGreenService.js
 * In-memory state store and simulation engine for Blue-Green deployments.
 * Persists environment state across API calls within a single server session.
 */

// ── Initial Environment State ───────────────────────────────────────────────
let environments = {
  blue: {
    id: 'blue',
    name: 'Blue Environment',
    version: 'v1.0.1',
    imageTag: 'ghcr.io/devops-lpu/app:v1.0.1',
    status: 'live',      // live | deploying | idle | failed
    health: 'healthy',   // healthy | unhealthy | checking
    trafficPercent: 100,
    cpuUsage: 38,
    memoryUsage: 512,
    updatedAt: new Date().toISOString(),
  },
  green: {
    id: 'green',
    name: 'Green Environment',
    version: 'v1.0.2',
    imageTag: 'ghcr.io/devops-lpu/app:v1.0.2',
    status: 'idle',
    health: 'unknown',
    trafficPercent: 0,
    cpuUsage: 0,
    memoryUsage: 0,
    updatedAt: new Date().toISOString(),
  },
};

let simulationLock = false;

// ── Helpers ──────────────────────────────────────────────────────────────────
const getEnvironments = () => ({ ...environments });

const emitUpdate = (io, event, payload) => {
  if (io) io.emit(event, payload);
};

const randomBetween = (min, max) =>
  Math.round(min + Math.random() * (max - min));

const touch = (env) => {
  environments[env].updatedAt = new Date().toISOString();
};

// ── Metric Drift — called every 4 s by the metrics ticker ───────────────────
const driftMetrics = (io) => {
  ['blue', 'green'].forEach((env) => {
    const e = environments[env];
    if (e.status === 'idle' || e.trafficPercent === 0) {
      environments[env].cpuUsage    = 0;
      environments[env].memoryUsage = 0;
    } else {
      const load = e.trafficPercent / 100;
      environments[env].cpuUsage    = Math.min(95, Math.max(5,  Math.round(e.cpuUsage    + randomBetween(-4, 4) * load)));
      environments[env].memoryUsage = Math.min(900, Math.max(64, Math.round(e.memoryUsage + randomBetween(-20, 20) * load)));
    }
    touch(env);
  });
  emitUpdate(io, 'bg-metrics-update', getEnvironments());
};

// ── Deploy to Green ──────────────────────────────────────────────────────────
const deployToGreen = async (io, version) => {
  if (simulationLock) throw new Error('A blue-green operation is already in progress.');
  simulationLock = true;

  const imageTag = `ghcr.io/devops-lpu/app:${version}`;

  environments.green = {
    ...environments.green,
    version,
    imageTag,
    status: 'deploying',
    health: 'unknown',
    trafficPercent: 0,
    cpuUsage: 0,
    memoryUsage: 0,
    updatedAt: new Date().toISOString(),
  };
  emitUpdate(io, 'bg-state-update', getEnvironments());
  emitUpdate(io, 'bg-event', { type: 'info', message: `🚀 Deploying ${version} to Green environment…` });

  // Simulate build & start stages
  const stages = [
    { ms: 1500, msg: '📦 Pulling image from GHCR…' },
    { ms: 2000, msg: '🐳 Stopping old Green containers…' },
    { ms: 2000, msg: '🟢 Starting new Green containers…' },
    { ms: 1500, msg: '⏳ Waiting for Green to become ready…' },
  ];

  for (const stage of stages) {
    await delay(stage.ms);
    emitUpdate(io, 'bg-event', { type: 'info', message: stage.msg });
  }

  environments.green.status = 'ready';
  environments.green.health = 'unknown';
  environments.green.cpuUsage = randomBetween(10, 20);
  environments.green.memoryUsage = randomBetween(128, 256);
  touch('green');

  simulationLock = false;
  emitUpdate(io, 'bg-state-update', getEnvironments());
  emitUpdate(io, 'bg-event', { type: 'success', message: `✅ Green environment ready with ${version}. Run health checks before shifting traffic.` });
};

// ── Health Check ─────────────────────────────────────────────────────────────
const runHealthChecks = async (io) => {
  if (simulationLock) throw new Error('An operation is already in progress.');
  simulationLock = true;

  ['blue', 'green'].forEach((env) => {
    environments[env].health = 'checking';
    touch(env);
  });
  emitUpdate(io, 'bg-state-update', getEnvironments());
  emitUpdate(io, 'bg-event', { type: 'info', message: '🔍 Running health checks on both environments…' });

  await delay(1200);
  emitUpdate(io, 'bg-event', { type: 'info', message: '✅ Blue /health → HTTP 200 OK' });
  environments.blue.health = 'healthy';
  touch('blue');
  emitUpdate(io, 'bg-state-update', getEnvironments());

  await delay(1000);
  emitUpdate(io, 'bg-event', { type: 'info', message: '✅ Green /health → HTTP 200 OK' });
  environments.green.health = 'healthy';
  touch('green');

  simulationLock = false;
  emitUpdate(io, 'bg-state-update', getEnvironments());
  emitUpdate(io, 'bg-event', { type: 'success', message: '🟢 All health checks passed. Safe to shift traffic.' });
};

// ── Traffic Switch ────────────────────────────────────────────────────────────
const switchTraffic = async (io, greenPercent) => {
  const bluePercent = 100 - greenPercent;
  environments.blue.trafficPercent  = bluePercent;
  environments.green.trafficPercent = greenPercent;

  if (greenPercent > 0 && environments.green.status === 'ready') {
    environments.green.status = 'live';
  }
  if (bluePercent === 0) {
    environments.blue.status = 'idle';
  } else {
    environments.blue.status = 'live';
  }

  touch('blue'); touch('green');
  emitUpdate(io, 'bg-state-update', getEnvironments());
  emitUpdate(io, 'bg-event', {
    type: 'info',
    message: `🔀 Traffic split → Blue: ${bluePercent}% | Green: ${greenPercent}%`,
  });
};

// ── Promote Green (Green becomes the new Blue) ────────────────────────────────
const promoteGreen = async (io) => {
  if (environments.green.health !== 'healthy') {
    throw new Error('Cannot promote: Green environment is not healthy. Run health checks first.');
  }
  if (simulationLock) throw new Error('An operation is already in progress.');
  simulationLock = true;

  emitUpdate(io, 'bg-event', { type: 'info', message: '🔄 Promoting Green → swapping environments…' });
  await delay(1000);

  const oldBlue = { ...environments.blue };
  const oldGreen = { ...environments.green };

  // Green takes over as live Blue
  environments.blue = {
    ...oldGreen,
    id: 'blue',
    name: 'Blue Environment',
    status: 'live',
    trafficPercent: 100,
    updatedAt: new Date().toISOString(),
  };

  // Old Blue becomes the idle Green (ready for next release)
  environments.green = {
    ...oldBlue,
    id: 'green',
    name: 'Green Environment',
    status: 'idle',
    trafficPercent: 0,
    cpuUsage: 0,
    memoryUsage: 0,
    updatedAt: new Date().toISOString(),
  };

  simulationLock = false;
  emitUpdate(io, 'bg-state-update', getEnvironments());
  emitUpdate(io, 'bg-event', { type: 'success', message: `🎉 Promotion complete! ${oldGreen.version} is now live on Blue.` });
};

// ── Revert to Blue ────────────────────────────────────────────────────────────
const revertToBlue = async (io) => {
  environments.blue.trafficPercent  = 100;
  environments.blue.status          = 'live';
  environments.green.trafficPercent = 0;
  environments.green.status         = 'idle';
  touch('blue'); touch('green');

  emitUpdate(io, 'bg-state-update', getEnvironments());
  emitUpdate(io, 'bg-event', { type: 'warning', message: `⏪ Reverted! 100% traffic back to Blue (${environments.blue.version}).` });
};

// ── Utility ──────────────────────────────────────────────────────────────────
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  getEnvironments,
  deployToGreen,
  runHealthChecks,
  switchTraffic,
  promoteGreen,
  revertToBlue,
  driftMetrics,
};
