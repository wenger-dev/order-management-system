require('dotenv').config();
const Redis = require('ioredis');

// Connect to Redis
const redis = new Redis(process.env.REDIS_URL);

async function sendTestNotification() {
  try {
    const testMessage = {
      userId: 'user123',
      orderId: 'order456',
      message: 'Your order has been processed successfully!'
    };

    // LPUSH to add message to the queue
    await redis.lpush('order_notifications', JSON.stringify(testMessage));
    console.log('Test notification sent to queue:', testMessage);
    
    // Close connection
    await redis.quit();
    console.log('Test completed');
    
  } catch (error) {
    console.error('Error sending test notification:', error);
    await redis.quit();
  }
}

// Send test notification
sendTestNotification();
