const { pool } = require('../config/db');

/**
 * Get all deployments with pagination
 */
const getAllDeployments = async (req, res, next) => {
  const limit = parseInt(req.query.limit) || 10;
  const offset = parseInt(req.query.offset) || 0;
  const env = req.query.environment || null;

  try {
    let query = 'SELECT * FROM deployments';
    let params = [];

    if (env) {
      query += ' WHERE environment = $1';
      params.push(env);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count for pagination headers
    let countQuery = 'SELECT COUNT(*) FROM deployments';
    let countParams = [];
    if (env) {
      countQuery += ' WHERE environment = $1';
      countParams.push(env);
    }
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single deployment details by ID
 */
const getDeploymentById = async (req, res, next) => {
  const { id } = req.params;

  try {
    const result = await pool.query('SELECT * FROM deployments WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Deployment with ID ${id} not found`
      });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Register a new deployment run (CI trigger)
 */
const createDeployment = async (req, res, next) => {
  const { environment, version, commit_sha, commit_message, triggered_by, status, logs, duration } = req.body;

  try {
    const query = `
      INSERT INTO deployments 
      (environment, version, commit_sha, commit_message, triggered_by, status, logs, duration)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    const finalTriggeredBy = triggered_by || (req.user ? req.user.name : 'Aishwarya Arya');
    const params = [
      environment,
      version,
      commit_sha || Math.random().toString(16).substring(2, 9),
      commit_message || 'Automated pipeline triggers',
      finalTriggeredBy,
      'in_progress',
      'Pipeline queued...',
      0
    ];

    const result = await pool.query(query, params);
    const createdDeploy = result.rows[0];

    // Log this system event
    await pool.query(
      'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
      ['backend', 'info', `Deployment ${version} (initiated) triggered for ${environment}`]
    );

    // Retrieve global Socket.io instance from Express app
    const io = req.app.get('io');
    
    // Simulate real-time pipeline rollout stages in background
    if (io) {
      const commitShaShort = createdDeploy.commit_sha;
      const branch = 'main';

      // 1. Initial Start
      io.emit('deployment-start', {
        id: createdDeploy.id,
        environment,
        version,
        commit_sha: commitShaShort,
        commit_message: createdDeploy.commit_message,
        triggered_by: finalTriggeredBy,
        stage: 'Build',
        status: 'build',
        progress: 15,
        elapsed: 1,
        branch
      });

      // Background pipeline transitions
      setTimeout(() => {
        io.emit('build-running', {
          id: createdDeploy.id,
          stage: 'Build',
          status: 'build',
          progress: 35,
          elapsed: 3,
          branch,
          commit_sha: commitShaShort,
          version
        });
      }, 2000);

      setTimeout(() => {
        io.emit('test-running', {
          id: createdDeploy.id,
          stage: 'Testing',
          status: 'testing',
          progress: 60,
          elapsed: 5,
          branch,
          commit_sha: commitShaShort,
          version
        });
      }, 4500);

      setTimeout(() => {
        io.emit('deploy-running', {
          id: createdDeploy.id,
          stage: 'Deploying',
          status: 'deploying',
          progress: 85,
          elapsed: 7,
          branch,
          commit_sha: commitShaShort,
          version
        });
      }, 7000);

      setTimeout(async () => {
        // If version name includes "fail" or "error", fail the deployment to test error behaviors
        const isFailure = version.toLowerCase().includes('fail') || version.toLowerCase().includes('error');
        
        if (isFailure) {
          const failureReason = 'Jest E2E Integration Suite crashed at route: GET /api/deployments/stats. Connection closed by host.';
          
          io.emit('deployment-failed', {
            id: createdDeploy.id,
            stage: 'Failed',
            status: 'failed',
            progress: 85,
            elapsed: 10,
            branch,
            commit_sha: commitShaShort,
            version,
            error: failureReason
          });

          // Save failure in database
          await pool.query(
            'UPDATE deployments SET status = $1, logs = $2, duration = $3 WHERE id = $4',
            ['failed', `[Pipeline Started]\n[ESLint] Passed\n[Jest] Unit Tests Passed (74/74)\n[Supertest] Crashed\nError: ${failureReason}`, 10, createdDeploy.id]
          );

          await pool.query(
            'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
            ['backend', 'error', `Deployment ID ${createdDeploy.id} (${version}) failed during integration tests`]
          );
        } else {
          io.emit('deployment-success', {
            id: createdDeploy.id,
            stage: 'Success',
            status: 'success',
            progress: 100,
            elapsed: 10,
            branch,
            commit_sha: commitShaShort,
            version
          });

          const successLogs = `[10:00:01] 🚀 Pipeline started\n[10:00:02] 🔍 Code syntax linting: Success\n[10:00:04] 🧪 Jest unit tests: 74/74 Passed\n[10:00:06] 🧪 supertest integration: 48/48 Passed\n[10:00:08] 🎭 Playwright E2E browser tests: 18/18 Passed\n[10:00:10] 🎉 Rolling deployment successful! Container mesh updated.`;

          // Save success in database
          await pool.query(
            'UPDATE deployments SET status = $1, logs = $2, duration = $3 WHERE id = $4',
            ['success', successLogs, 10, createdDeploy.id]
          );

          await pool.query(
            'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
            ['backend', 'info', `Deployment ID ${createdDeploy.id} (${version}) completed successfully`]
          );
        }
      }, 10000);
    }

    res.status(201).json({
      success: true,
      message: 'Deployment simulated pipeline initiated',
      data: createdDeploy
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update deployment details (e.g. updating log trace or status on finish)
 */
const updateDeployment = async (req, res, next) => {
  const { id } = req.params;
  const { status, logs, duration } = req.body;

  try {
    // Check if exists
    const check = await pool.query('SELECT * FROM deployments WHERE id = $1', [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Deployment with ID ${id} not found`
      });
    }

    const current = check.rows[0];

    const updatedStatus = status || current.status;
    const updatedLogs = logs || current.logs;
    const updatedDuration = duration !== undefined ? duration : current.duration;

    const query = `
      UPDATE deployments
      SET status = $1, logs = $2, duration = $3
      WHERE id = $4
      RETURNING *
    `;
    const result = await pool.query(query, [updatedStatus, updatedLogs, updatedDuration, id]);

    // Log the finish status
    await pool.query(
      'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
      ['backend', updatedStatus === 'failed' ? 'error' : 'info', `Deployment ID ${id} status updated to ${updatedStatus}`]
    );

    res.status(200).json({
      success: true,
      message: 'Deployment updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete deployment history entry (Admin only)
 */
const deleteDeployment = async (req, res, next) => {
  const { id } = req.params;

  try {
    const check = await pool.query('SELECT * FROM deployments WHERE id = $1', [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Deployment with ID ${id} not found`
      });
    }

    await pool.query('DELETE FROM deployments WHERE id = $1', [id]);

    await pool.query(
      'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
      ['backend', 'warning', `Deployment history ID ${id} deleted by ${req.user.name}`]
    );

    res.status(200).json({
      success: true,
      message: 'Deployment history entry deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get dashboard aggregated metrics
 */
const getStats = async (req, res, next) => {
  try {
    // 1. Total runs
    const countRes = await pool.query('SELECT COUNT(*) FROM deployments');
    const totalRuns = parseInt(countRes.rows[0].count);

    if (totalRuns === 0) {
      return res.status(200).json({
        success: true,
        data: {
          totalRuns: 0,
          successRate: 0,
          avgDuration: 0,
          byEnvironment: {},
          byStatus: {},
          recentLogs: []
        }
      });
    }

    // 2. Success rate
    const successRes = await pool.query("SELECT COUNT(*) FROM deployments WHERE status = 'success'");
    const successfulRuns = parseInt(successRes.rows[0].count);
    const successRate = totalRuns > 0 ? Math.round((successfulRuns / totalRuns) * 100) : 0;

    // 3. Average duration for successful runs
    const avgRes = await pool.query("SELECT AVG(duration) as avg_dur FROM deployments WHERE status = 'success' AND duration > 0");
    const avgDuration = Math.round(parseFloat(avgRes.rows[0].avg_dur || 0));

    // 4. Status breakdown
    const statusRes = await pool.query("SELECT status, COUNT(*) as count FROM deployments GROUP BY status");
    const byStatus = {};
    statusRes.rows.forEach(row => {
      byStatus[row.status] = parseInt(row.count);
    });

    // 5. Environment breakdown
    const envRes = await pool.query("SELECT environment, COUNT(*) as count FROM deployments GROUP BY environment");
    const byEnvironment = {};
    envRes.rows.forEach(row => {
      byEnvironment[row.environment] = parseInt(row.count);
    });

    // 6. Get last 10 system logs
    const logsRes = await pool.query("SELECT * FROM system_logs ORDER BY created_at DESC LIMIT 10");

    res.status(200).json({
      success: true,
      data: {
        totalRuns,
        successRate,
        avgDuration,
        byEnvironment,
        byStatus,
        recentLogs: logsRes.rows
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/deployments/stable
 * Returns all deployments with status = 'success', ordered newest first.
 */
const getStableDeployments = async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT * FROM deployments WHERE status = 'success' ORDER BY created_at DESC LIMIT 20"
    );
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/deployments/current
 * Returns the single most recent deployment (any status).
 */
const getCurrentDeployment = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM deployments ORDER BY created_at DESC LIMIT 1'
    );
    const current = result.rows[0] || null;
    res.status(200).json({ success: true, data: current });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/deployments/rollback/:version
 * Initiates a one-click rollback to the specified version tag.
 * Prevents concurrent rollbacks using an in-memory lock.
 */
const rollbackDeployment = async (req, res, next) => {
  const { version } = req.params;
  const { rollbackService, handleRollbackFailure, isRollbackLocked } = require('../services/rollbackService');

  try {
    // Safety guard: block concurrent rollbacks
    if (isRollbackLocked()) {
      return res.status(409).json({
        success: false,
        message: 'A rollback or deployment is already in progress. Please wait for it to complete.'
      });
    }

    // Find the target stable deployment
    const targetResult = await pool.query(
      "SELECT * FROM deployments WHERE version = $1 AND status = 'success' ORDER BY created_at DESC LIMIT 1",
      [version]
    );

    if (targetResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No stable deployment found for version ${version}. Cannot rollback.`
      });
    }

    const targetDeployment = targetResult.rows[0];

    // Get the current live deployment
    const currentResult = await pool.query(
      'SELECT * FROM deployments ORDER BY created_at DESC LIMIT 1'
    );
    const currentDeployment = currentResult.rows[0] || null;

    // Create rollback history record
    const rollbackRecord = await pool.query(
      `INSERT INTO rollback_history
        (target_version, from_version, environment, triggered_by, status, logs)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        version,
        currentDeployment ? currentDeployment.version : 'unknown',
        targetDeployment.environment,
        req.user ? req.user.name : 'Aishwarya Arya',
        'in_progress',
        'Rollback initiated...'
      ]
    );

    const rollbackId = rollbackRecord.rows[0].id;

    await pool.query(
      'INSERT INTO system_logs (service, level, message) VALUES ($1, $2, $3)',
      ['rollback', 'info', `Rollback #${rollbackId} initiated: ${currentDeployment?.version} → ${version}`]
    );

    const io = req.app.get('io');

    // Kick off the background rollback simulation
    rollbackService(io, targetDeployment, currentDeployment, rollbackId).catch(async (err) => {
      await handleRollbackFailure(io, rollbackId, version, err.message);
    });

    res.status(202).json({
      success: true,
      message: `Rollback to ${version} initiated successfully`,
      data: {
        rollbackId,
        targetVersion: version,
        fromVersion: currentDeployment ? currentDeployment.version : 'unknown',
        environment: targetDeployment.environment
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllDeployments,
  getDeploymentById,
  createDeployment,
  updateDeployment,
  deleteDeployment,
  getStats,
  getStableDeployments,
  getCurrentDeployment,
  rollbackDeployment,
};
