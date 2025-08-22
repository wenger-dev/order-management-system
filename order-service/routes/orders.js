const express = require('express');
const Order = require('../models/Order');
const { auth, requireManager, requireUser } = require('../middleware/auth');

const router = express.Router();

// Get all orders (manager/admin or own orders)
router.get('/', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      customerId,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    const query = { isActive: true };
    
    // Users can only see their own orders unless they're manager/admin
    if (req.user.role === 'user') {
      query['customer.userId'] = req.user.userId;
    }
    
    if (status) {
      query.status = status;
    }
    
    if (customerId && req.user.role !== 'user') {
      query['customer.userId'] = customerId;
    }
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const orders = await Order.find(query)
      .populate('items.product', 'name sku price')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Order.countDocuments(query);

    res.json({
      orders,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total,
      hasNext: page * limit < total,
      hasPrev: page > 1
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch orders',
      details: error.message 
    });
  }
});

// Get order by ID (manager/admin or own order)
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id)
      .populate('items.product', 'name sku price description');
    
    if (!order || !order.isActive) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Users can only view their own orders unless they're manager/admin
    if (req.user.role === 'user' && order.customer.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ order });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch order',
      details: error.message 
    });
  }
});

// Create new order (authenticated users)
router.post('/', auth, requireUser, async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      billingAddress,
      paymentMethod,
      tax = 0,
      shipping = 0
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item' });
    }

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const total = subtotal + tax + shipping;

    const order = new Order({
      customer: {
        userId: req.user.userId,
        email: req.body.customerEmail,
        name: req.body.customerName
      },
      items: items.map(item => ({
        product: item.productId,
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity
      })),
      subtotal,
      tax,
      shipping,
      total,
      shippingAddress,
      billingAddress,
      paymentMethod
    });

    await order.save();

    // Add to Redis queue for processing
    const redis = req.app.locals.redis;
    const queueData = {
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerEmail: order.customer.email,
      customerName: order.customer.name,
      total: order.total,
      timestamp: new Date().toISOString()
    };

    await redis.lpush('order_queue', JSON.stringify(queueData));
    console.log(`Order ${order.orderNumber} added to processing queue`);

    res.status(201).json({
      message: 'Order created successfully',
      order,
      queueStatus: 'added_to_queue'
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to create order',
      details: error.message 
    });
  }
});

// Update order status (manager/admin only)
router.put('/:id/status', auth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    
    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    await order.updateStatus(status, notes);

    // Add to Redis queue for notifications
    const redis = req.app.locals.redis;
    const notificationData = {
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerEmail: order.customer.email,
      customerName: order.customer.name,
      status: status,
      timestamp: new Date().toISOString()
    };

    await redis.lpush('notification_queue', JSON.stringify(notificationData));
    console.log(`Status update notification queued for order ${order.orderNumber}`);

    res.json({
      message: 'Order status updated successfully',
      order
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to update order status',
      details: error.message 
    });
  }
});

// Cancel order (manager/admin or own order)
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Users can only cancel their own orders unless they're manager/admin
    if (req.user.role === 'user' && order.customer.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Only pending or confirmed orders can be cancelled
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ 
        error: 'Order cannot be cancelled in current status',
        currentStatus: order.status
      });
    }

    await order.updateStatus('cancelled', `Cancelled: ${reason || 'No reason provided'}`);

    // Add to Redis queue for notifications
    const redis = req.app.locals.redis;
    const notificationData = {
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerEmail: order.customer.email,
      customerName: order.customer.name,
      status: 'cancelled',
      reason: reason,
      timestamp: new Date().toISOString()
    };

    await redis.lpush('notification_queue', JSON.stringify(notificationData));

    res.json({
      message: 'Order cancelled successfully',
      order
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to cancel order',
      details: error.message 
    });
  }
});

// Get order statistics (manager/admin only)
router.get('/stats/overview', auth, requireManager, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const query = { isActive: true };
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const totalOrders = await Order.countDocuments(query);
    const ordersByStatus = await Order.aggregate([
      { $match: query },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const totalRevenue = await Order.aggregate([
      { $match: { ...query, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);

    const averageOrderValue = await Order.aggregate([
      { $match: { ...query, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, average: { $avg: '$total' } } }
    ]);

    res.json({
      totalOrders,
      ordersByStatus: ordersByStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      totalRevenue: totalRevenue[0]?.total || 0,
      averageOrderValue: averageOrderValue[0]?.average || 0
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch order statistics',
      details: error.message 
    });
  }
});

// Get orders by status (manager/admin only)
router.get('/status/:status', auth, requireManager, async (req, res) => {
  try {
    const { status } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const orders = await Order.find({ 
      status, 
      isActive: true 
    })
    .populate('items.product', 'name sku')
    .populate('customer.userId', 'username email')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await Order.countDocuments({ status, isActive: true });

    res.json({
      orders,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch orders by status',
      details: error.message 
    });
  }
});

module.exports = router;
