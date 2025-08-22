require('dotenv').config();
const Redis = require('ioredis');

// Connect to Redis
const redis = new Redis(process.env.REDIS_URL);

redis.on('connect', () => {
  console.log('Connected to Redis');
});

redis.on('error', (err) => {
  console.error('Redis connection error:', err);
});

// Worker function to process order notifications
async function processOrderNotifications() {
  while (true) {
    try {
      // BRPOP order_notifications with 0 timeout (blocking)
      const result = await redis.brpop('order_notifications', 0);
      
      if (result && result[1]) {
        try {
          // Parse the JSON message
          const msg = JSON.parse(result[1]);
          
          // Process the notification
          console.log("Email sent to user", msg.userId, "for order", msg.orderId);
          
          // Here you could add actual email sending logic
          // await sendEmail(msg.userId, msg.orderId);
          
        } catch (parseError) {
          console.error('Error parsing message:', parseError);
          console.error('Raw message:', result[1]);
        }
      }
    } catch (error) {
      console.error('Worker error:', error);
      console.log('Retrying in 5 seconds...');
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

// Graceful shutdown handling
process.on('SIGINT', async () => {
  console.log('Shutting down worker...');
  await redis.quit();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down worker...');
  await redis.quit();
  process.exit(0);
});

// Start the worker
console.log('Starting order notification worker...');
console.log('Waiting for messages on order_notifications queue...');
processOrderNotifications().catch(err => {
  console.error('Fatal worker error:', err);
  process.exit(1);
});
