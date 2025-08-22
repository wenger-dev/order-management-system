# Order Management System - Complete Guide

A comprehensive microservices-based order management system with React frontend, featuring user authentication, product management, order processing, and background job handling.

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)
- Git

### 1. Clone and Setup
```bash
git clone <your-repo-url>
cd order-mgmt
```

### 2. Environment Setup
Create a `.env` file in the root directory:
```bash
# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here

# MongoDB Configuration
MONGO_URI=mongodb://admin:password@localhost:27017/order-mgmt?authSource=admin

# Redis Configuration
REDIS_URL=redis://localhost:6379

# Logging
LOG_LEVEL=info
```

### 3. Start All Services
```bash
docker compose up --build
```

### 4. Access the Application
- **Frontend**: http://localhost:3000
- **Auth Service API**: http://localhost:3001/docs
- **Product Service API**: http://localhost:3002/docs
- **Order Service API**: http://localhost:3003/docs
- **Worker Service API**: http://localhost:3004/docs

## 🏗️ System Architecture

### Microservices Overview
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Auth Service  │    │ Product Service │
│   (React)       │◄──►│   (Port 3001)   │    │  (Port 3002)   │
│   (Port 3000)   │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Order Service  │    │ Worker Service  │    │     Redis      │
│  (Port 3003)    │    │  (Port 3004)    │    │   (Port 6379)  │
│                 │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐    ┌─────────────────┐
│     MongoDB     │    │   Background    │
│   (Port 27017)  │    │   Jobs Queue    │
└─────────────────┘    └─────────────────┘
```

## 🔧 Services Breakdown

### 1. Frontend Service (Port 3000)
**Technology**: React 18, React Router, Axios
**Purpose**: User interface for the entire system

**Features**:
- User registration and login
- Product browsing and ordering
- Order history and tracking
- Responsive design for all devices

### 2. Auth Service (Port 3001)
**Technology**: Node.js, Express, JWT, MongoDB
**Purpose**: User authentication and authorization

**Endpoints**:
- `POST /auth/register` - User registration
- `POST /auth/login` - User authentication
- `POST /auth/admin/create` - Admin user creation
- `GET /auth/profile` - Get user profile
- `PUT /auth/profile` - Update user profile

### 3. Product Service (Port 3002)
**Technology**: Node.js, Express, MongoDB
**Purpose**: Product catalog and inventory management

**Endpoints**:
- `GET /products` - List all products
- `POST /products` - Create new product
- `GET /products/:id` - Get product details
- `PUT /products/:id` - Update product
- `DELETE /products/:id` - Delete product
- `GET /categories` - List categories

### 4. Order Service (Port 3003)
**Technology**: Node.js, Express, MongoDB
**Purpose**: Order processing and management

**Endpoints**:
- `POST /orders` - Create new order
- `GET /orders` - Get user orders
- `GET /orders/:id` - Get order details
- `PUT /orders/:id` - Update order status
- `DELETE /orders/:id` - Cancel order

### 5. Worker Service (Port 3004)
**Technology**: Node.js, Redis
**Purpose**: Background job processing

**Features**:
- Redis queue processing
- Email notification handling
- Order status updates
- Error handling with retry logic

### 6. Database Services
- **MongoDB**: Primary data storage
- **Redis**: Caching and job queues

## 👥 User Guide

### Customer Journey

#### 1. Registration
1. Navigate to http://localhost:3000
2. Click "Register" in the navigation
3. Fill in your details:
   - Username
   - Email
   - Password
   - Confirm Password
4. Click "Register" button
5. You'll  be redirected to login after successful registration

#### 2. Login
1. Click "Login" in the navigation
2. Enter your email and password
3. Click "Login" button
4. Upon successful login, you'll be redirected to the Products page

#### 3. Browse Products
1. View the product catalog on the Products page
2. Each product shows:
   - Product name and description
   - Price
   - Stock availability
   - "Add to Order" button

#### 4. Create Orders
1. Click "Add to Order" on any product
2. The product will be added to your current order
3. You'll see a success message
4. Navigate to "My Orders" to view your order history

#### 5. View Order History
1. Click "My Orders" in the navigation
2. View all your past and current orders
3. Each order shows:
   - Order ID
   - Status
   - Total amount
   - Creation date
   - List of items

### Admin Features

#### Create Admin Users
```bash
# Using the API directly
curl -X POST http://localhost:3001/auth/admin/create \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@example.com",
    "password": "admin123",
    "role": "admin"
  }'
```

#### Manage Products
```bash
# Add new product
curl -X POST http://localhost:3002/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New Product",
    "description": "Product description",
    "price": 99.99,
    "category": "Electronics",
    "stock": 100
  }'

# Update product
curl -X PUT http://localhost:3002/products/:id \
  -H "Content-Type: application/json" \
  -d '{
    "price": 89.99,
    "stock": 95
  }'
```

## 🗄️ Database Management

### Seed Database with Sample Data
```bash
# Navigate to scripts directory
cd scripts

# Install dependencies
npm install

# Run the seeding script
npm run seed
```

This will create:
- 4 product categories (Electronics, Clothing, Books, Home & Garden)
- 7 sample products with realistic data
- Proper category associations

### Database Schema

#### Users Collection
```javascript
{
  _id: ObjectId,
  username: String,
  email: String,
  password: String (hashed),
  role: String (user/admin),
  createdAt: Date,
  updatedAt: Date
}
```

#### Products Collection
```javascript
{
  _id: ObjectId,
  name: String,
  description: String,
  price: Number,
  category: String,
  stock: Number,
  createdAt: Date,
  updatedAt: Date
}
```

#### Orders Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  items: [{
    productId: ObjectId,
    quantity: Number,
    price: Number
  }],
  total: Number,
  status: String,
  createdAt: Date,
  updatedAt: Date
}
```

## 🔄 Background Jobs

### Redis Queue Processing
The Worker Service continuously processes jobs from the Redis queue:

1. **Order Notifications**: Sends email confirmations when orders are created
2. **Status Updates**: Updates order statuses based on business logic
3. **Inventory Updates**: Adjusts product stock levels

### Monitor Worker Service
```bash
# View worker service logs
docker compose logs -f worker-service

# Check Redis queue status
docker exec -it order-mgmt-redis redis-cli
> LLEN order_notifications
> LRANGE order_notifications 0 -1
```

## 🧪 Testing

### Test Individual Services
```bash
# Test Auth Service
curl http://localhost:3001/health

# Test Product Service
curl http://localhost:3002/health

# Test Order Service
curl http://localhost:3003/health

# Test Worker Service
curl http://localhost:3004/health
```

### Test Frontend
1. Open http://localhost:3000 in your browser
2. Register a new user
3. Login with the created credentials
4. Browse products and create orders
5. View order history

### Test API Endpoints
All services provide Swagger documentation:
- Auth: http://localhost:3001/docs
- Products: http://localhost:3002/docs
- Orders: http://localhost:3003/docs
- Worker: http://localhost:3004/docs

## 🐛 Troubleshooting

### Common Issues

#### 1. Port Already in Use
```bash
# Check what's using the port
netstat -ano | findstr :3000

# Kill the process
taskkill /PID <PID> /F
```

#### 2. Docker Build Failures
```bash
# Clean up Docker
docker system prune -a

# Rebuild specific service
docker compose build --no-cache auth-service
```

#### 3. Database Connection Issues
```bash
# Check MongoDB status
docker compose logs mongo

# Check Redis status
docker compose logs redis

# Restart database services
docker compose restart mongo redis
```

#### 4. Frontend Not Loading
```bash
# Check frontend logs
docker compose logs frontend

# Rebuild frontend
docker compose build --no-cache frontend
docker compose up frontend
```

### Logs and Debugging
```bash
# View all service logs
docker compose logs

# View specific service logs
docker compose logs auth-service

# Follow logs in real-time
docker compose logs -f

# Check service status
docker compose ps
```

## 📊 Monitoring and Health Checks

### Health Check Endpoints
- Auth Service: `GET /health`
- Product Service: `GET /health`
- Order Service: `GET /health`
- Worker Service: `GET /health`

### Docker Health Checks
All services include Docker health checks that monitor:
- Service responsiveness
- Database connectivity
- Redis connectivity
- API endpoint availability

## 🔒 Security Features

### Authentication
- JWT-based token authentication
- Password hashing with bcrypt
- Role-based access control (RBAC)
- Secure session management

### API Security
- Input validation and sanitization
- CORS configuration
- Rate limiting (configurable)
- Request logging and monitoring

## 📱 Frontend Features

### Responsive Design
- Mobile-first approach
- Cross-browser compatibility
- Progressive Web App (PWA) ready
- Accessible UI components

### State Management
- React Context API for authentication
- Local storage for persistent login
- Optimistic UI updates
- Error boundary handling

## 🚀 Deployment

### Production Deployment
```bash
# Build production images
docker compose -f docker-compose.prod.yml build

# Deploy to production
docker compose -f docker-compose.prod.yml up -d

# Scale services
docker compose -f docker-compose.prod.yml up -d --scale worker-service=3
```

### Environment Variables for Production
```bash
NODE_ENV=production
JWT_SECRET=<strong-production-secret>
MONGO_URI=<production-mongodb-uri>
REDIS_URL=<production-redis-uri>
LOG_LEVEL=warn
```

## 📚 API Reference

### Authentication Headers
```bash
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

### Common Response Format
```json
{
  "success": true,
  "data": {},
  "message": "Operation successful"
}
```

### Error Response Format
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

### Code Style
- Use ES6+ features
- Follow ESLint configuration
- Write meaningful commit messages
- Include JSDoc comments for functions

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Getting Help
1. Check the troubleshooting section above
2. Review service logs for errors
3. Check API documentation at `/docs` endpoints
4. Open an issue in the repository

### Community
- GitHub Issues: For bug reports and feature requests
- GitHub Discussions: For questions and general discussion
- Wiki: For detailed documentation and examples

---

**Happy Ordering! 🛒✨**
