# Order Management Microservices

A Node.js microservices architecture for order management with JWT authentication, RBAC, and Redis-based queuing.

## Architecture

- **auth-service**: JWT authentication and RBAC management
- **product-service**: Product CRUD operations with RBAC
- **order-service**: Order management with Redis queue integration
- **worker-service**: Background job processor consuming Redis queues
- **Infrastructure**: MongoDB (data) + Redis (cache/queue)

## Tech Stack

- **Runtime**: Node.js 18
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Cache/Queue**: Redis with ioredis
- **Authentication**: JWT with jsonwebtoken
- **Security**: bcryptjs for password hashing
- **Documentation**: Swagger UI
- **Containerization**: Docker + Docker Compose

## Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)
- Git

## Quick Start

1. **Clone and setup environment:**
   ```bash
   git clone <repository-url>
   cd order-mgmt
   cp env.example .env
   # Edit .env with your JWT_SECRET
   ```

2. **Start all services:**
   ```bash
   docker-compose up -d
   ```

3. **View services:**
   - Auth Service: http://localhost:3001/docs
   - Product Service: http://localhost:3002/docs
   - Order Service: http://localhost:3003/docs
   - Worker Service: http://localhost:3004/docs

## Service Details

### Auth Service (Port 3001)
- User registration and login
- JWT token generation
- Role-based access control
- User management

### Product Service (Port 3002)
- Product CRUD operations
- Inventory management
- RBAC-protected endpoints

### Order Service (Port 3003)
- Order creation and management
- Order status updates
- Redis queue integration
- RBAC-protected operations

### Worker Service (Port 3004)
- Background job processing
- Redis queue consumption
- Email notification simulation

## Development

### Local Development
```bash
# Install dependencies for a service
cd auth-service
npm install

# Run service locally
npm run dev

# Run tests
npm test
```

### Docker Development
```bash
# Build and start specific service
docker-compose up -d auth-service

# View logs
docker-compose logs -f auth-service

# Rebuild service
docker-compose up -d --build auth-service
```

### Database Access
```bash
# MongoDB shell
docker exec -it order-mgmt-mongo mongosh -u admin -p password

# Redis CLI
docker exec -it order-mgmt-redis redis-cli
```

## API Documentation

Each service exposes Swagger UI at `/docs` endpoint:
- Interactive API documentation
- Request/response examples
- Authentication requirements
- RBAC permissions

## Environment Variables

Key configuration in `.env`:
- `JWT_SECRET`: Shared secret for all services
- `MONGO_URI`: MongoDB connection string
- `REDIS_URL`: Redis connection string
- Service-specific ports and URLs

## Health Checks

All services provide health endpoints:
- `GET /health` - Service status
- `GET /health/detailed` - Detailed health information

## Monitoring

- Service logs via `docker-compose logs`
- MongoDB data persistence
- Redis queue monitoring
- Health check endpoints

## Troubleshooting

1. **Service won't start**: Check Docker logs and environment variables
2. **Database connection issues**: Verify MongoDB container is running
3. **JWT errors**: Ensure `JWT_SECRET` is set consistently across services
4. **Port conflicts**: Check if ports 3001-3004 are available

## License

MIT License
