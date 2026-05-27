/**
 * rollbackService.js
 * Simulates a real-world Docker container rollback pipeline.
 * Emits real-time Socket.io events for each progressive stage.
 */

const { pool } = require('../config/db');

// In-memory lock: prevents concurrent rollbacks from stomping each other
let rollbackInProgress = false;

/**
 * Returns true if a rollback or active deployment is currently running.
 */
const isRollbackLocked = () => rollbackInProgress;

/**
 * Core rollback simulation engine.
 * Stages: Preparing → Pulling Image → Restarting Services → Health Verification → Traffic Switch → Completed
 *
 * @param {object} io          - Socket.io server instance
 * @param {object} deployment  - The stable deployment object to roll back to
 * @param {object} current     - The current (failed/newer) deployment
 * @param {number} rollbackId  - The newly created rollback log record ID
 */
const rollbackService = async (io, deployment, current, rollbackId) => {
  rollbackInProgress = true;

  const emit = (event, payload) => {
    if (io) io.emit(event, payload);
  };

  const stages = [
    { key: 'preparing',     label: 'Preparing Rollback',          duration: 2000,  progress: 15  },
    { key: 'pulling',       label: 'Pulling Previous Image',       duration: 3000,  progress: 35  },
    { key: 'restarting',    label: 'Restarting Services',          duration: 2500,  progress: 58  },
    { key: 'health',        label: 'Health Verification',          duration: 2000,  progress: 78  },
    { key: 'traffic',       label: 'Traffic Switch',               duration: 1500,  progress: 92  },
    { key: 'completed',     label: 'Rollback Completed',           duration: 500,   progress: 100 },
  ];

  const rollbackId_ = rollbackId;
  const targetVersion = deployment.version;
  const imageTag = `ghcr.io/devops-lpu/${deployment.environment}-app:${targetVersion}`;

  let accumulatedTime = 0;

  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i];
    accumulatedTime += stage.duration;

    await new Promise((resolve) => setTimeout(resolve, stage.duration));

    emit('rollback-progress', {
      rollbackId: rollbackId_,
      stageIndex: i,
      stageKey: stage.key,
      stageLabel: stage.label,
      progress: stage.progress,
      targetVersion,
      imageTag,
      elapsed: Math.round(accumulatedTime / 1000),
      totalStages: stages.length,
    });

    // Log each stage into system_logs
    await pool.query(
      'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
      ['rollback', 'info', `[Rollback #${rollbackId_}] Stage: ${stage.label} (${stage.progress}%)`]
    );
  }

  // Mark rollback record as success
  const rollbackLogs = stages.map((s, idx) =>
    `[${String(idx + 1).padStart(2, '0')}] ✅ ${s.label} — Done`
  ).join('\n');

  await pool.query(
    'UPDATE rollback_history SET status = $1, logs = $2, completed_at = NOW() WHERE id = $3',
    ['success', rollbackLogs, rollbackId_]
  );

  // Update the deployment to reflect the rolled-back state
  await pool.query(
    `INSERT INTO deployments
      (environment, version, commit_sha, commit_message, triggered_by, status, logs, duration)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      deployment.environment,
      `${targetVersion}-rollback`,
      deployment.commit_sha,
      `Rolled back to ${targetVersion} from ${current ? current.version : 'latest'}`,
      'System Rollback Engine',
      'success',
      rollbackLogs,
      Math.round(accumulatedTime / 1000),
    ]
  );

  await pool.query(
    'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
    ['rollback', 'info', `Rollback #${rollbackId_} to ${targetVersion} completed successfully. Traffic switched.`]
  );

  emit('rollback-success', {
    rollbackId: rollbackId_,
    targetVersion,
    imageTag,
    message: `Traffic successfully switched to ${targetVersion}`,
  });

  rollbackInProgress = false;
};

/**
 * Handles a rollback failure mid-process.
 * Updates the rollback history with the error and emits a failure event.
 */
const handleRollbackFailure = async (io, rollbackId, targetVersion, errorMessage) => {
  rollbackInProgress = false;

  if (io) {
    io.emit('rollback-failed', {
      rollbackId,
      targetVersion,
      error: errorMessage,
    });
  }

  await pool.query(
    'UPDATE rollback_history SET status = $1, logs = $2, completed_at = NOW() WHERE id = $3',
    ['failed', `Rollback failed: ${errorMessage}`, rollbackId]
  );

  await pool.query(
    'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
    ['rollback', 'error', `Rollback #${rollbackId} to ${targetVersion} FAILED: ${errorMessage}`]
  );
};

module.exports = { rollbackService, handleRollbackFailure, isRollbackLocked };
