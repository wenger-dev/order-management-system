const express = require('express');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { auth, requireManager } = require('../middleware/auth');

const router = express.Router();

// Get all categories (public)
router.get('/', async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .populate('parent', 'name slug')
      .sort({ sortOrder: 1, name: 1 });

    res.json({ categories });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch categories',
      details: error.message 
    });
  }
});

// Get category by ID (public)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id)
      .populate('parent', 'name slug')
      .populate('productCount');
    
    if (!category || !category.isActive) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ category });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch category',
      details: error.message 
    });
  }
});

// Create category (manager/admin only)
router.post('/', auth, requireManager, async (req, res) => {
  try {
    const { name, description, slug, parent, image, sortOrder } = req.body;

    // Check if slug already exists
    const existingCategory = await Category.findOne({ slug });
    if (existingCategory) {
      return res.status(400).json({ error: 'Category with this slug already exists' });
    }

    // Validate parent category if provided
    if (parent) {
      const parentCategory = await Category.findById(parent);
      if (!parentCategory) {
        return res.status(400).json({ error: 'Invalid parent category' });
      }
    }

    const category = new Category({
      name,
      description,
      slug,
      parent,
      image,
      sortOrder: sortOrder || 0
    });

    await category.save();

    res.status(201).json({
      message: 'Category created successfully',
      category
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to create category',
      details: error.message 
    });
  }
});

// Update category (manager/admin only)
router.put('/:id', auth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Check slug uniqueness if changing
    if (updateData.slug && updateData.slug !== category.slug) {
      const existingCategory = await Category.findOne({ slug: updateData.slug });
      if (existingCategory) {
        return res.status(400).json({ error: 'Category with this slug already exists' });
      }
    }

    // Validate parent category if changing
    if (updateData.parent) {
      // Prevent self-reference
      if (updateData.parent === id) {
        return res.status(400).json({ error: 'Category cannot be its own parent' });
      }
      
      const parentCategory = await Category.findById(updateData.parent);
      if (!parentCategory) {
        return res.status(400).json({ error: 'Invalid parent category' });
      }
    }

    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('parent', 'name slug');

    res.json({
      message: 'Category updated successfully',
      category: updatedCategory
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to update category',
      details: error.message 
    });
  }
});

// Delete category (manager/admin only)
router.delete('/:id', auth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Check if category has products
    const productCount = await Product.countDocuments({ 
      category: id, 
      isActive: true 
    });
    
    if (productCount > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete category with active products',
        productCount 
      });
    }

    // Check if category has subcategories
    const subcategoryCount = await Category.countDocuments({ 
      parent: id, 
      isActive: true 
    });
    
    if (subcategoryCount > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete category with subcategories',
        subcategoryCount 
      });
    }

    // Soft delete
    category.isActive = false;
    await category.save();

    res.json({ message: 'Category deactivated successfully' });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to delete category',
      details: error.message 
    });
  }
});

// Get category tree (public)
router.get('/tree/hierarchy', async (req, res) => {
  try {
    const buildTree = (categories, parentId = null) => {
      return categories
        .filter(cat => cat.parent?.toString() === parentId?.toString())
        .map(cat => ({
          ...cat.toObject(),
          children: buildTree(categories, cat._id)
        }));
    };

    const categories = await Category.find({ isActive: true })
      .populate('parent', 'name slug')
      .sort({ sortOrder: 1, name: 1 });

    const tree = buildTree(categories);

    res.json({ categories: tree });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch category tree',
      details: error.message 
    });
  }
});

// Get products by category (public)
router.get('/:id/products', async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const category = await Category.findById(id);
    if (!category || !category.isActive) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const products = await Product.find({ 
      category: id, 
      isActive: true 
    })
    .populate('category', 'name slug')
    .sort({ name: 1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await Product.countDocuments({ 
      category: id, 
      isActive: true 
    });

    res.json({
      category,
      products,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch category products',
      details: error.message 
    });
  }
});

module.exports = router;
