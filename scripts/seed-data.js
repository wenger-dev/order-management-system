require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://admin:password@localhost:27017/order-mgmt?authSource=admin', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Sample data
const categories = [
  { name: 'Electronics', description: 'Electronic devices and gadgets' },
  { name: 'Clothing', description: 'Fashion and apparel' },
  { name: 'Books', description: 'Books and literature' },
  { name: 'Home & Garden', description: 'Home improvement and gardening' }
];

const products = [
  {
    name: 'Smartphone X',
    description: 'Latest smartphone with advanced features',
    price: 699.99,
    category: 'Electronics',
    stock: 50
  },
  {
    name: 'Laptop Pro',
    description: 'High-performance laptop for professionals',
    price: 1299.99,
    category: 'Electronics',
    stock: 25
  },
  {
    name: 'Wireless Headphones',
    description: 'Premium noise-canceling headphones',
    price: 199.99,
    category: 'Electronics',
    stock: 100
  },
  {
    name: 'Cotton T-Shirt',
    description: 'Comfortable cotton t-shirt',
    price: 24.99,
    category: 'Clothing',
    stock: 200
  },
  {
    name: 'Denim Jeans',
    description: 'Classic blue denim jeans',
    price: 59.99,
    category: 'Clothing',
    stock: 150
  },
  {
    name: 'Programming Guide',
    description: 'Complete guide to modern programming',
    price: 39.99,
    category: 'Books',
    stock: 75
  },
  {
    name: 'Garden Tool Set',
    description: 'Essential tools for gardening',
    price: 89.99,
    category: 'Home & Garden',
    stock: 30
  }
];

async function seedData() {
  try {
    console.log('Starting database seeding...');

    // Create categories first
    console.log('Creating categories...');
    for (const category of categories) {
      try {
        await axios.post('http://localhost:3002/categories', category);
        console.log(`Created category: ${category.name}`);
      } catch (error) {
        if (error.response?.status === 409) {
          console.log(`Category already exists: ${category.name}`);
        } else {
          console.error(`Error creating category ${category.name}:`, error.message);
        }
      }
    }

    // Create products
    console.log('Creating products...');
    for (const product of products) {
      try {
        await axios.post('http://localhost:3002/products', product);
        console.log(`Created product: ${product.name}`);
      } catch (error) {
        if (error.response?.status === 409) {
          console.log(`Product already exists: ${product.name}`);
        } else {
          console.error(`Error creating product ${product.name}:`, error.message);
        }
      }
    }

    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    mongoose.connection.close();
  }
}

// Run the seeding
seedData();
