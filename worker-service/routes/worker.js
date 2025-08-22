const express = require('express');
const router = express.Router();

// Get worker status
router.get('/status', (req, res) => {
  res.json({
    service: 'worker-service',
    status: 'running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    queues: {
      order_queue: 'active',
      notification_queue: 'active'
    }
  });
});

// Get queue statistics
router.get('/queues/stats', async (req, res) => {
  try {
    const redis = req.app.locals.redis;
    
    const orderQueueLength = await redis.llen('order_queue');
    const notificationQueueLength = await redis.llen('notification_queue');
    
    res.json({
      queues: {
        order_queue: {
          name: 'Order Processing Queue',
          length: orderQueueLength,
          status: 'active'
        },
        notification_queue: {
          name: 'Notification Queue',
          length: notificationQueueLength,
          status: 'active'
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch queue statistics',
      details: error.message 
    });
  }
});

// Get queue contents (for monitoring)
router.get('/queues/:queueName/contents', async (req, res) => {
  try {
    const { queueName } = req.params;
    const { limit = 10 } = req.query;
    
    const redis = req.app.locals.redis;
    
    // Validate queue name
    if (!['order_queue', 'notification_queue'].includes(queueName)) {
      return res.status(400).json({ error: 'Invalid queue name' });
    }
    
    const queueLength = await redis.llen(queueName);
    const contents = await redis.lrange(queueName, 0, limit - 1);
    
    const parsedContents = contents.map(item => {
      try {
        return JSON.parse(item);
      } catch (e) {
        return { raw: item, parseError: true };
      }
    });
    
    res.json({
      queue: queueName,
      totalItems: queueLength,
      displayedItems: parsedContents.length,
      contents: parsedContents,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch queue contents',
      details: error.message 
    });
  }
});

// Clear a specific queue (admin function)
router.delete('/queues/:queueName/clear', async (req, res) => {
  try {
    const { queueName } = req.params;
    const redis = req.app.locals.redis;
    
    // Validate queue name
    if (!['order_queue', 'notification_queue'].includes(queueName)) {
      return res.status(400).json({ error: 'Invalid queue name' });
    }
    
    const queueLength = await redis.llen(queueName);
    await redis.del(queueName);
    
    res.json({
      message: `Queue ${queueName} cleared successfully`,
      clearedItems: queueLength,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to clear queue',
      details: error.message 
    });
  }
});

// Get processing statistics
router.get('/stats/processing', (req, res) => {
  // This would typically track actual processing metrics
  // For now, return mock data
  res.json({
    processingStats: {
      ordersProcessed: Math.floor(Math.random() * 1000),
      notificationsSent: Math.floor(Math.random() * 500),
      averageProcessingTime: '2.5s',
      successRate: '98.5%'
    },
    timestamp: new Date().toISOString()
  });
});

// Manual trigger for processing (for testing)
router.post('/trigger/process', async (req, res) => {
  try {
    const redis = req.app.locals.redis;
    
    // Check if there are items in queues
    const orderQueueLength = await redis.llen('order_queue');
    const notificationQueueLength = await redis.llen('notification_queue');
    
    if (orderQueueLength === 0 && notificationQueueLength === 0) {
      return res.json({
        message: 'No items in queues to process',
        queues: {
          order_queue: orderQueueLength,
          notification_queue: notificationQueueLength
        }
      });
    }
    
    // Trigger immediate processing
    console.log('Manual processing trigger activated');
    
    res.json({
      message: 'Manual processing triggered',
      queues: {
        order_queue: orderQueueLength,
        notification_queue: notificationQueueLength
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to trigger processing',
      details: error.message 
    });
  }
});

module.exports = router;
