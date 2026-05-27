const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const deploymentRoutes = require('./routes/deploymentRoutes');
const environmentRoutes = require('./routes/environmentRoutes');
const { errorHandler } = require('./middleware/errorMiddleware');
const { pool } = require('./config/db');

const app = express();

// Record server startup time
const startTime = Date.now();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Dynamic HTTP logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[HTTP] ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/deployments', deploymentRoutes);
app.use('/api/environments', environmentRoutes);

// Health Endpoint (Used by Docker Healthcheck and pipeline verification)
app.get('/health', async (req, res) => {
  let dbStatus = 'unhealthy';
  try {
    // Quick probe to check DB status
    const result = await pool.query('SELECT NOW()');
    if (result.rows.length > 0) {
      dbStatus = 'healthy';
    }
  } catch (err) {
    console.error('Healthcheck DB connection error:', err.message);
  }

  const status = dbStatus === 'healthy' ? 200 : 500;
  
  res.status(status).json({
    status: dbStatus === 'healthy' ? 'UP' : 'DOWN',
    version: process.env.APP_VERSION || 'v1.0.1',
    commit_sha: process.env.GIT_COMMIT_SHA || 'd4e5f6a',
    database: dbStatus,
    uptime: Math.round((Date.now() - startTime) / 1000), // in seconds
    timestamp: new Date().toISOString()
  });
});

// Root API welcome endpoint
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the DevOps Full Stack Application Deployment Pipeline REST API',
    documentation: 'See README for API usage details'
  });
});

// Catch-all route handler for 404s
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} not found`
  });
});

// Global Error Handler Middleware
app.use(errorHandler);

module.exports = app;
