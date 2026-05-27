const app = require('./app');
const { initializeDatabase } = require('./config/db');
const dotenv = require('dotenv');
const http = require('http');
const socketIo = require('socket.io');

dotenv.config();

const PORT = process.env.PORT || 5005;

const startServer = async () => {
  try {
    // Await database initialization and migrations
    await initializeDatabase();
    
    // Create HTTP Server
    const server = http.createServer(app);
    
    // Initialize Socket.io Server
    const io = socketIo(server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      }
    });

    app.set('io', io);

    io.on('connection', (socket) => {
      console.log('🔌 Client connected to DevOps WebSocket');
      // Send current environment state immediately on connect
      const { getEnvironments } = require('./services/blueGreenService');
      socket.emit('bg-state-update', getEnvironments());
      socket.on('disconnect', () => {
        console.log('🔌 Client disconnected from DevOps WebSocket');
      });
    });

    // Live metrics drift ticker — updates CPU/memory every 4 seconds
    const { driftMetrics } = require('./services/blueGreenService');
    setInterval(() => driftMetrics(io), 4000);

    // Start listening on http server
    server.listen(PORT, () => {
      console.log(`==================================================`);
      console.log(`🚀 DevOps Backend Server running on port ${PORT}`);
      console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`⚡ Health Endpoint: http://localhost:${PORT}/health`);
      console.log(`==================================================`);
    });
  } catch (error) {
    console.error('CRITICAL: Failed to start backend server:', error.message);
    process.exit(1);
  }
};

startServer();
