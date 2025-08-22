# Order Management System Frontend

A React-based frontend application for the Order Management System.

## Features

- **User Authentication**: Register and login functionality
- **Product Browsing**: View available products with details
- **Order Management**: Add products to orders and view order history
- **Responsive Design**: Modern, mobile-friendly interface

## Customer Flow

1. **Register** → Create a new account
2. **Login** → Authenticate with existing credentials
3. **Browse Products** → View available products and add to orders
4. **Add Order** → Select products and create orders
5. **View Orders** → Check order history and status

## Getting Started

### Prerequisites

- Node.js 18+ 
- Docker (for containerized deployment)

### Development

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker compose up frontend

# Or build the image separately
docker build -t order-mgmt-frontend .
docker run -p 3000:3000 order-mgmt-frontend
```

## API Integration

The frontend connects directly to the backend services:

- **Auth Service** (Port 3001): User authentication and registration
- **Product Service** (Port 3002): Product catalog and management
- **Order Service** (Port 3003): Order creation and management

## Environment Variables

- `REACT_APP_API_URL`: Backend API base URL (defaults to http://localhost:3001)

## Project Structure

```
src/
├── components/          # React components
│   ├── Register.js     # User registration form
│   ├── Login.js        # User login form
│   ├── Products.js     # Product browsing and ordering
│   └── Orders.js       # Order history display
├── context/            # React context
│   └── AuthContext.js  # Authentication state management
├── App.js              # Main application component
└── index.js            # Application entry point
```

## Available Scripts

- `npm start`: Start development server
- `npm run build`: Build production bundle
- `npm test`: Run test suite
- `npm run eject`: Eject from Create React App (irreversible)
