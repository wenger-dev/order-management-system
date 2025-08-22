const express = require('express');

const router = express.Router();

// Basic health check
router.get('/', (req, res) => {
  res.json({
    service: 'worker-service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Detailed health check
router.get('/detailed', async (req, res) => {
  try {
    const redis = req.app.locals.redis;
    const redisStatus = redis.status === 'ready' ? 'connected' : 'disconnected';
    const memoryUsage = process.memoryUsage();
    
    // Check queue health
    const orderQueueLength = await redis.llen('order_queue');
    const notificationQueueLength = await redis.llen('notification_queue');
    
    res.json({
      service: 'worker-service',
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
      redis: {
        status: redisStatus,
        host: redis.options.host || 'N/A',
        port: redis.options.port || 'N/A'
      },
      queues: {
        order_queue: {
          status: 'active',
          length: orderQueueLength
        },
        notification_queue: {
          status: 'active',
          length: notificationQueueLength
        }
      },
      processing: {
        status: 'active',
        orderProcessing: 'running',
        notificationProcessing: 'running'
      }
    });
  } catch (error) {
    res.status(500).json({
      service: 'worker-service',
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
