const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

// Basic health check
router.get('/', (req, res) => {
  res.json({
    service: 'order-service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Detailed health check
router.get('/detailed', async (req, res) => {
  try {
    const mongoStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    const redis = req.app.locals.redis;
    const redisStatus = redis.status === 'ready' ? 'connected' : 'disconnected';
    const memoryUsage = process.memoryUsage();
    
    res.json({
      service: 'order-service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: process.version,
      memory: {
        rss: `${Math.round(memoryUsage.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)} MB`,
        heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)} MB`
      },
      database: {
        status: mongoStatus,
        name: mongoose.connection.name || 'N/A'
      },
      redis: {
        status: redisStatus,
        host: redis.options.host || 'N/A',
        port: redis.options.port || 'N/A'
      }
    });
  } catch (error) {
    res.status(500).json({
      service: 'order-service',
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
