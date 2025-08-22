require('dotenv').config();
const express = require('express');
const Redis = require('ioredis');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

const healthRoutes = require('./routes/health');
const workerRoutes = require('./routes/worker');

const app = express();
const PORT = process.env.PORT || 3004;

// Redis connection
const redis = new Redis(process.env.REDIS_URL, {
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true
});

redis.on('connect', () => {
  console.log('Connected to Redis');
});

redis.on('error', (err) => {
  console.error('Redis connection error:', err);
});

// Make redis available to routes
app.locals.redis = redis;

// Middleware
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger documentation
const swaggerDocument = YAML.load('./swagger.yml');
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Routes
app.use('/health', healthRoutes);
app.use('/worker', workerRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    service: 'worker-service',
    version: '1.0.0',
    status: 'running',
    documentation: '/docs'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Worker service running on port ${PORT}`);
  console.log(`Swagger docs available at http://localhost:${PORT}/docs`);
  
  // Start background job processing
  startJobProcessing();
});

// Background job processing
async function startJobProcessing() {
  console.log('Starting background job processing...');
  
  // Process order queue
  processOrderQueue();
  
  // Process notification queue
  processNotificationQueue();
}

// Process order queue
async function processOrderQueue() {
  setInterval(async () => {
    try {
      const orderData = await redis.brpop('order_queue', 1);
      if (orderData) {
        const order = JSON.parse(orderData[1]);
        console.log(`Processing order: ${order.orderNumber}`);
        
        // Simulate order processing
        await processOrder(order);
        
        console.log(`Order ${order.orderNumber} processed successfully`);
      }
    } catch (error) {
      console.error('Error processing order queue:', error);
    }
  }, 1000);
}

// Process notification queue
async function processNotificationQueue() {
  setInterval(async () => {
    try {
      const notificationData = await redis.brpop('notification_queue', 1);
      if (notificationData) {
        const notification = JSON.parse(notificationData[1]);
        console.log(`Processing notification for order: ${notification.orderNumber}`);
        
        // Simulate sending notification
        await sendNotification(notification);
        
        console.log(`Notification sent for order ${notification.orderNumber}`);
      }
    } catch (error) {
      console.error('Error processing notification queue:', error);
    }
  }, 1000);
}

// Simulate order processing
async function processOrder(order) {
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Log order processing
  console.log(`Order ${order.orderNumber} processed for customer ${order.customerName}`);
  console.log(`Total amount: $${order.total}`);
  
  // Simulate inventory check, payment processing, etc.
  console.log('Inventory checked, payment processed, order confirmed');
}

// Simulate sending notification
async function sendNotification(notification) {
  // Simulate notification sending time
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Log notification
  console.log(`Email sent to ${notification.customerEmail}`);
  console.log(`Subject: Order ${notification.orderNumber} - ${notification.status}`);
  console.log(`Message: Your order has been ${notification.status}`);
  
  if (notification.reason) {
    console.log(`Reason: ${notification.reason}`);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await redis.quit();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await redis.quit();
  process.exit(0);
});

module.exports = app;
