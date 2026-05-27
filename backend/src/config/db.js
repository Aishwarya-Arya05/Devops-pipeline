const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'devops_db'}`,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

// In-Memory Database Fallback Storage
let useMock = false;
const mockUsers = [];
const mockDeployments = [];
const mockLogs = [];
const mockRollbackHistory = [];

const initializeDatabase = async () => {
  try {
    console.log('Probing PostgreSQL connection...');
    const client = await pool.connect();
    
    try {
      console.log('Database connected. Initializing schema...');
      
      // Create Users Table
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          email VARCHAR(100) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          role VARCHAR(20) DEFAULT 'developer',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create Deployments Table
      await client.query(`
        CREATE TABLE IF NOT EXISTS deployments (
          id SERIAL PRIMARY KEY,
          environment VARCHAR(50) NOT NULL,
          version VARCHAR(50) NOT NULL,
          status VARCHAR(20) NOT NULL,
          commit_sha VARCHAR(100) NOT NULL,
          commit_message TEXT,
          triggered_by VARCHAR(100) NOT NULL,
          logs TEXT,
          duration INTEGER,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create System Logs Table
      await client.query(`
        CREATE TABLE IF NOT EXISTS system_logs (
          id SERIAL PRIMARY KEY,
          service VARCHAR(50) NOT NULL,
          level VARCHAR(20) NOT NULL,
          message TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create Rollback History Table
      await client.query(`
        CREATE TABLE IF NOT EXISTS rollback_history (
          id SERIAL PRIMARY KEY,
          target_version VARCHAR(50) NOT NULL,
          from_version VARCHAR(50),
          environment VARCHAR(50),
          triggered_by VARCHAR(100),
          status VARCHAR(20) DEFAULT 'in_progress',
          logs TEXT,
          completed_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Default Admin Seed
      const userRes = await client.query('SELECT * FROM users WHERE email = $1', ['admin@devops.lpu.in']);
      if (userRes.rows.length === 0) {
        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await client.query(
          'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)',
          ['Aishwarya Arya', 'admin@devops.lpu.in', hashedPassword, 'admin']
        );
        console.log('Default user seeded.');
      }

      // Default deployments Seed
      const deployRes = await client.query('SELECT COUNT(*) FROM deployments');
      if (parseInt(deployRes.rows[0].count) === 0) {
        await client.query(`
          INSERT INTO deployments (environment, version, status, commit_sha, commit_message, triggered_by, duration, logs) VALUES
          ('production', 'v1.0.0', 'success', '8f9a2e3', 'Initial stable production release', 'Aishwarya Arya', 245, 'Deploying services...\nAll services healthy.\nNginx proxy reloaded.'),
          ('production', 'v1.0.1-rc1', 'failed', '3e4f5a6', 'Update API endpoint routing config', 'Aishwarya Arya', 120, 'Deploying services...\nError: backend service healthcheck failed.\nRolling back to v1.0.0...'),
          ('production', 'v1.0.1', 'success', 'd4e5f6a', 'Fix API routing error and verify health check', 'Aishwarya Arya', 260, 'Deploying services...\nDatabase connection ready.\nAll services healthy.\nDeploy complete with zero downtime.'),
          ('staging', 'v1.1.0-beta', 'success', 'a1b2c3d', 'Feature/add pipeline metrics page', 'Aishwarya Arya', 180, 'Deploying to staging...\nBuild complete.\nTests passed.\nDeployment complete.')
        `);
      }

      console.log('Database initialization completed.');
    } finally {
      client.release();
    }
  } catch (err) {
    console.warn('⚠️ WARNING: Failed to connect to PostgreSQL. Activating In-Memory Database Fallback.');
    useMock = true;
    setupMockDatabase();
  }
};

// Seed Mock Data in memory
const setupMockDatabase = () => {
  const bcrypt = require('bcryptjs');
  const adminPassword = bcrypt.hashSync('admin123', 10);
  
  mockUsers.push({
    id: 1,
    name: 'Aishwarya Arya',
    email: 'admin@devops.lpu.in',
    password: adminPassword,
    role: 'admin',
    created_at: new Date()
  });

  const generatedLogs = `[12:00:01] 🚀 Pipeline triggered by Aishwarya Arya for environment: PRODUCTION
[12:00:05] 🔍 Running ESLint code quality gates... (Passed)
[12:00:18] 🧪 Jest Unit Test Suite Results: 74 / 74 test cases passed successfully
[12:00:32] 🧪 supertest results: 48 / 48 API integration tests passed.
[12:01:10] 🎭 Playwright Results: 18 / 18 end-to-end user flows validated.
[12:02:40] 🎉 Zero-downtime rolling deployment complete. Version v1.0.1 is LIVE!`;

  mockDeployments.push(
    {
      id: 1,
      environment: 'production',
      version: 'v1.0.0',
      status: 'success',
      commit_sha: '8f9a2e3',
      commit_message: 'Initial stable production release',
      triggered_by: 'Aishwarya Arya',
      duration: 245,
      logs: 'Deploying services...\nAll services healthy.',
      created_at: new Date(Date.now() - 3600000 * 2)
    },
    {
      id: 2,
      environment: 'production',
      version: 'v1.0.1-rc1',
      status: 'failed',
      commit_sha: '3e4f5a6',
      commit_message: 'Update API endpoint routing config',
      triggered_by: 'Aishwarya Arya',
      duration: 120,
      logs: 'Deploying services...\nError: backend service healthcheck failed.\nRolling back...',
      created_at: new Date(Date.now() - 3600000 * 1.5)
    },
    {
      id: 3,
      environment: 'production',
      version: 'v1.0.1',
      status: 'success',
      commit_sha: 'd4e5f6a',
      commit_message: 'Fix API routing error and verify health check',
      triggered_by: 'Aishwarya Arya',
      duration: 260,
      logs: generatedLogs,
      created_at: new Date(Date.now() - 3600000)
    }
  );

  mockLogs.push(
    { id: 1, service: 'db', level: 'info', message: 'In-Memory fallback database engine active.', created_at: new Date() },
    { id: 2, service: 'backend', level: 'info', message: 'Express Server running with in-memory persistence.', created_at: new Date() }
  );

  // Overwrite Pool Query method to intercept SQL commands in-memory
  pool.query = async (text, params = []) => {
    const queryStr = text.trim().replace(/\s+/g, ' ');

    // 1. SELECT * FROM users WHERE email = $1
    if (queryStr.includes('SELECT * FROM users WHERE email =')) {
      const email = params[0];
      const match = mockUsers.find(u => u.email === email);
      return { rows: match ? [{ ...match }] : [] };
    }

    // 2. INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING ...
    if (queryStr.includes('INSERT INTO users')) {
      const [name, email, password, role] = params;
      const newUser = {
        id: mockUsers.length + 1,
        name,
        email,
        password,
        role: role || 'developer',
        created_at: new Date()
      };
      mockUsers.push(newUser);
      return { rows: [newUser] };
    }

    // 3. SELECT id, name, email, role, created_at FROM users WHERE id = $1
    if (queryStr.includes('SELECT id, name, email, role, created_at FROM users WHERE id =')) {
      const id = params[0];
      const match = mockUsers.find(u => u.id === id);
      return { rows: match ? [{ ...match }] : [] };
    }

    // 4. SELECT * FROM deployments ORDER BY created_at DESC
    if (queryStr.includes('SELECT * FROM deployments')) {
      // Return a copy sorted by created_at DESC
      const sorted = [...mockDeployments].sort((a, b) => b.created_at - a.created_at);
      return { rows: sorted };
    }

    // 5. SELECT COUNT(*) FROM deployments
    if (queryStr.includes('SELECT COUNT(*) FROM deployments') || queryStr.includes('SELECT COUNT(*) FROM deployments WHERE')) {
      let count = mockDeployments.length;
      if (params[0]) {
        count = mockDeployments.filter(d => d.environment === params[0]).length;
      }
      return { rows: [{ count: count.toString() }] };
    }

    // 5b. SELECT AVG(duration) as avg_dur FROM deployments WHERE status = 'success' AND duration > 0
    if (queryStr.includes('SELECT AVG(duration)')) {
      const successfulDeploys = mockDeployments.filter(d => d.status === 'success' && d.duration > 0);
      const totalDuration = successfulDeploys.reduce((sum, d) => sum + d.duration, 0);
      const avg = successfulDeploys.length > 0 ? Math.round(totalDuration / successfulDeploys.length) : 0;
      return { rows: [{ avg_dur: avg }] };
    }

    // 6. INSERT INTO deployments (environment, version, commit_sha, commit_message, triggered_by, status, logs, duration)
    if (queryStr.includes('INSERT INTO deployments')) {
      const [environment, version, commit_sha, commit_message, triggered_by, status, logs, duration] = params;
      const newDeploy = {
        id: mockDeployments.length + 1,
        environment,
        version,
        commit_sha,
        commit_message,
        triggered_by,
        status,
        logs,
        duration,
        created_at: new Date()
      };
      mockDeployments.push(newDeploy);
      return { rows: [newDeploy] };
    }

    // 7. UPDATE deployments SET status = $1, logs = $2, duration = $3 WHERE id = $4
    if (queryStr.includes('UPDATE deployments')) {
      const [status, logs, duration, id] = params;
      const index = mockDeployments.findIndex(d => d.id === parseInt(id));
      if (index !== -1) {
        mockDeployments[index] = {
          ...mockDeployments[index],
          status,
          logs,
          duration
        };
        return { rows: [mockDeployments[index]] };
      }
      return { rows: [] };
    }

    // 8. DELETE FROM deployments WHERE id = $1
    if (queryStr.includes('DELETE FROM deployments WHERE id =')) {
      const id = params[0];
      const index = mockDeployments.findIndex(d => d.id === parseInt(id));
      if (index !== -1) {
        mockDeployments.splice(index, 1);
        return { rows: [{ id }] };
      }
      return { rows: [] };
    }

    // 9. SELECT NOW()
    if (queryStr.includes('SELECT NOW()')) {
      return { rows: [{ now: new Date() }] };
    }

    // 10. INSERT INTO system_logs (service, level, message)
    if (queryStr.includes('INSERT INTO system_logs')) {
      const [service, level, message] = params;
      const newLog = {
        id: mockLogs.length + 1,
        service,
        level,
        message,
        created_at: new Date()
      };
      mockLogs.push(newLog);
      return { rows: [newLog] };
    }

    // 11. SELECT status, COUNT(*) FROM deployments GROUP BY status
    if (queryStr.includes('SELECT status, COUNT(*)')) {
      const statusCounts = {};
      mockDeployments.forEach(d => {
        statusCounts[d.status] = (statusCounts[d.status] || 0) + 1;
      });
      const rows = Object.entries(statusCounts).map(([status, count]) => ({ status, count }));
      return { rows };
    }

    // 12. SELECT environment, COUNT(*) FROM deployments GROUP BY environment
    if (queryStr.includes('SELECT environment, COUNT(*)')) {
      const envCounts = {};
      mockDeployments.forEach(d => {
        envCounts[d.environment] = (envCounts[d.environment] || 0) + 1;
      });
      const rows = Object.entries(envCounts).map(([environment, count]) => ({ environment, count }));
      return { rows };
    }

    // 13. SELECT * FROM system_logs ORDER BY created_at DESC
    if (queryStr.includes('SELECT * FROM system_logs')) {
      const sorted = [...mockLogs].sort((a, b) => b.created_at - a.created_at).slice(0, 10);
      return { rows: sorted };
    }

    // 14. SELECT * FROM deployments WHERE status = 'success' (stable deployments)
    if (queryStr.includes("WHERE status = 'success'") && queryStr.includes('SELECT * FROM deployments')) {
      const stable = [...mockDeployments]
        .filter(d => d.status === 'success')
        .sort((a, b) => b.created_at - a.created_at)
        .slice(0, 20);
      return { rows: stable };
    }

    // 15. SELECT * FROM deployments WHERE version = $1 AND status = 'success' (rollback target lookup)
    if (queryStr.includes("WHERE version = $1 AND status = 'success'")) {
      const version = params[0];
      const matches = mockDeployments
        .filter(d => d.version === version && d.status === 'success')
        .sort((a, b) => b.created_at - a.created_at);
      return { rows: matches.length > 0 ? [{ ...matches[0] }] : [] };
    }

    // 16. INSERT INTO rollback_history
    if (queryStr.includes('INSERT INTO rollback_history')) {
      const [target_version, from_version, environment, triggered_by, status, logs] = params;
      const newRecord = {
        id: mockRollbackHistory.length + 1,
        target_version,
        from_version,
        environment,
        triggered_by,
        status: status || 'in_progress',
        logs: logs || 'Rollback initiated...',
        completed_at: null,
        created_at: new Date()
      };
      mockRollbackHistory.push(newRecord);
      return { rows: [newRecord] };
    }

    // 17. UPDATE rollback_history SET status = $1, logs = $2, completed_at = NOW() WHERE id = $3
    if (queryStr.includes('UPDATE rollback_history')) {
      const [status, logs, id] = params;
      const index = mockRollbackHistory.findIndex(r => r.id === parseInt(id));
      if (index !== -1) {
        mockRollbackHistory[index] = {
          ...mockRollbackHistory[index],
          status,
          logs,
          completed_at: new Date()
        };
        return { rows: [mockRollbackHistory[index]] };
      }
      return { rows: [] };
    }

    // 18. SELECT * FROM rollback_history ORDER BY created_at DESC
    if (queryStr.includes('SELECT * FROM rollback_history')) {
      const sorted = [...mockRollbackHistory].sort((a, b) => b.created_at - a.created_at);
      return { rows: sorted };
    }

    return { rows: [] };
  };
};

module.exports = {
  pool,
  initializeDatabase
};
