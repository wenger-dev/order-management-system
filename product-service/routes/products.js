const express = require('express');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { auth, requireManager, requireUser } = require('../middleware/auth');

const router = express.Router();

// Get all products (public, but with optional auth for additional info)
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      category, 
      search, 
      minPrice, 
      maxPrice, 
      inStock,
      sortBy = 'name',
      sortOrder = 'asc'
    } = req.query;
    
    const query = { isActive: true };
    
    if (category) {
      query.category = category;
    }
    
    if (search) {
      query.$text = { $search: search };
    }
    
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }
    
    if (inStock === 'true') {
      query['inventory.quantity'] = { $gt: 0 };
    }
    
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Product.countDocuments(query);

    res.json({
      products,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total,
      hasNext: page * limit < total,
      hasPrev: page > 1
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch products',
      details: error.message 
    });
  }
});

// Get product by ID (public)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id)
      .populate('category', 'name slug description');
    
    if (!product || !product.isActive) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ product });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch product',
      details: error.message 
    });
  }
});

// Create product (manager/admin only)
router.post('/', auth, requireManager, async (req, res) => {
  try {
    const {
      name,
      description,
      sku,
      category,
      price,
      cost,
      inventory,
      images,
      tags,
      weight,
      dimensions,
      supplier
    } = req.body;

    // Check if SKU already exists
    const existingProduct = await Product.findOne({ sku });
    if (existingProduct) {
      return res.status(400).json({ error: 'Product with this SKU already exists' });
    }

    // Validate category exists
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return res.status(400).json({ error: 'Invalid category' });
    }

    const product = new Product({
      name,
      description,
      sku,
      category,
      price,
      cost,
      inventory,
      images,
      tags,
      weight,
      dimensions,
      supplier
    });

    await product.save();

    res.status(201).json({
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to create product',
      details: error.message 
    });
  }
});

// Update product (manager/admin only)
router.put('/:id', auth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Check SKU uniqueness if changing
    if (updateData.sku && updateData.sku !== product.sku) {
      const existingProduct = await Product.findOne({ sku: updateData.sku });
      if (existingProduct) {
        return res.status(400).json({ error: 'Product with this SKU already exists' });
      }
    }

    // Validate category if changing
    if (updateData.category) {
      const categoryExists = await Category.findById(updateData.category);
      if (!categoryExists) {
        return res.status(400).json({ error: 'Invalid category' });
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('category', 'name slug');

    res.json({
      message: 'Product updated successfully',
      product: updatedProduct
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to update product',
      details: error.message 
    });
  }
});

// Delete product (manager/admin only)
router.delete('/:id', auth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Soft delete
    product.isActive = false;
    await product.save();

    res.json({ message: 'Product deactivated successfully' });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to delete product',
      details: error.message 
    });
  }
});

// Update inventory (manager/admin only)
router.put('/:id/inventory', auth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, operation = 'set' } = req.body;
    
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await product.updateInventory(quantity, operation);

    res.json({
      message: 'Inventory updated successfully',
      product
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to update inventory',
      details: error.message 
    });
  }
});

// Search products (public)
router.get('/search/query', async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const products = await Product.find(
      { $text: { $search: q }, isActive: true },
      { score: { $meta: 'textScore' } }
    )
    .populate('category', 'name slug')
    .sort({ score: { $meta: 'textScore' } })
    .limit(parseInt(limit));

    res.json({ products, query: q });
  } catch (error) {
    res.status(500).json({ 
      error: 'Search failed',
      details: error.message 
    });
  }
});

// Get low stock products (manager/admin only)
router.get('/inventory/low-stock', auth, requireManager, async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
      $expr: {
        $lte: ['$inventory.quantity', '$inventory.lowStockThreshold']
      }
    })
    .populate('category', 'name')
    .select('name sku inventory category');

    res.json({ products });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch low stock products',
      details: error.message 
    });
  }
});

// Get product statistics (manager/admin only)
router.get('/stats/overview', auth, requireManager, async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments({ isActive: true });
    const activeProducts = await Product.countDocuments({ 
      isActive: true, 
      'inventory.quantity': { $gt: 0 } 
    });
    const lowStockProducts = await Product.countDocuments({
      isActive: true,
      $expr: {
        $lte: ['$inventory.quantity', '$inventory.lowStockThreshold']
      }
    });

    const totalValue = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, total: { $sum: { $multiply: ['$price', '$inventory.quantity'] } } } }
    ]);

    res.json({
      totalProducts,
      activeProducts,
      outOfStock: totalProducts - activeProducts,
      lowStockProducts,
      totalInventoryValue: totalValue[0]?.total || 0
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch product statistics',
      details: error.message 
    });
  }
});

module.exports = router;
