# StockFlow Pro

## Full Stack Inventory & Billing Management System

StockFlow Pro is a modern full-stack inventory,
billing, and business management application designed
for small and medium-sized businesses.

The application provides centralized management of
products, categories, suppliers, customers, inventory,
GST billing, payments, and sales reports.

## Technology Stack

![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)

## Key Features

### Authentication and Authorization

- Secure user registration and login
- JWT-based authentication
- Password hashing using bcrypt
- Admin and Staff role-based access
- Protected frontend and backend routes

### Dashboard

- Live business statistics
- Total products and inventory overview
- Sales and profit analytics
- Low-stock and out-of-stock alerts
- Recent invoices
- Interactive charts

### Product Management

- Add, edit, and manage products
- Unique SKU management
- Barcode support
- Purchase and selling prices
- GST rates and HSN codes
- Product search and filters
- Pagination
- Soft deletion

### Category Management

- Create and update categories
- Category-wise product organization
- Product count tracking
- Category search

### Supplier Management

- Supplier profiles
- Contact and address management
- GSTIN and PAN details
- Payment terms
- Credit limit management

### Customer Management

- Individual and business customers
- Billing and shipping addresses
- Customer purchase history
- Credit limit management
- Outstanding balance tracking

### Inventory Management

- Stock IN
- Stock OUT
- Stock adjustments
- Inventory movement history
- Low-stock monitoring
- Automatic stock updates
- MongoDB transactions
- Stock validation

### Billing and GST

- Invoice generation
- Automatic invoice numbering
- CGST, SGST, and IGST calculations
- Product discounts
- Automatic inventory deduction
- Multiple payment methods
- Invoice printing and PDF saving
- Unpaid invoice cancellation
- Automatic stock restoration

### Payment Management

- Outstanding payment collection
- Partial and full payments
- Payment history
- Customer outstanding balance updates
- Duplicate payment request protection

### Sales Reports

- Daily sales reports
- Monthly sales reports
- Yearly sales reports
- Custom date range reports
- Revenue and profit analysis
- GST breakdown
- Top-selling products
- CSV export

### Security

- Helmet security headers
- API rate limiting
- Login rate limiting
- Registration rate limiting
- CORS configuration
- Environment variable protection
- Role-based financial data protection
- Input validation
- Request size limits

### Responsive User Interface

- Professional dashboard layout
- Responsive sidebar
- Mobile hamburger navigation
- Interactive charts
- Toast notifications
- Responsive tables

## Technical Architecture

```text
React + TypeScript Frontend
            |
         Axios
            |
     REST API / JWT
            |
    Node.js + Express.js
            |
 Controllers + Middleware
            |
      Mongoose ODM
            |
    MongoDB Replica Set
```

## Project Structure

```text
StockFlow-Pro/
|
|-- backend/
|   |-- config/
|   |-- controllers/
|   |-- middleware/
|   |-- models/
|   |-- routes/
|   |-- scripts/
|   |-- utils/
|   |-- .env.example
|   |-- package.json
|   |-- server.js
|
|-- frontend/
|   |-- public/
|   |-- src/
|   |   |-- assets/
|   |   |-- components/
|   |   |-- context/
|   |   |-- layouts/
|   |   |-- pages/
|   |   |-- services/
|   |   |-- types/
|   |   |-- App.tsx
|   |   |-- main.tsx
|   |-- package.json
|   |-- vite.config.ts
|
|-- .gitignore
|-- README.md
```

## Prerequisites

- Node.js
- npm
- MongoDB configured as a replica set
- Git

## Local Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd StockFlow-Pro
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example`.

```env
PORT=5000
NODE_ENV=development

MONGO_URI=mongodb://localhost:27017/stockflow_pro?replicaSet=rs0

JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=1d

FRONTEND_URL=http://localhost:5173
TRUST_PROXY=0

BUSINESS_NAME=StockFlow Pro
BUSINESS_GSTIN=
BUSINESS_ADDRESS=Maharashtra, India
BUSINESS_STATE=Maharashtra
```

Generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Ensure the MongoDB replica set is running and has
an elected primary before starting the backend.

```bash
npm run dev
```

Backend URL:

http://localhost:5000

### 3. Frontend setup

Open a separate terminal.

```bash
cd frontend
npm install
```

Create a frontend `.env` file.

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

http://localhost:5173

### 4. Production build

```bash
cd frontend
npm run build
```

## API Modules

| Module | Base Endpoint |
|--------|---------------|
| Authentication | /api/auth |
| Products | /api/products |
| Categories | /api/categories |
| Suppliers | /api/suppliers |
| Customers | /api/customers |
| Inventory | /api/inventory |
| Invoices | /api/invoices |
| Reports | /api/reports |
| Health Check | /api/health |

## Database Models

- User
- Product
- Category
- Supplier
- Customer
- StockMovement
- Invoice
- Payment
- Counter

## Engineering Highlights

- Modular REST API architecture
- Type-safe frontend development
- Reusable React components
- MongoDB transaction-based stock management
- Atomic invoice and payment operations
- Role-based access control
- Financial data protection
- Centralized API service layer
- Responsive dashboard design
- Environment-based configuration

## Screenshots

Application screenshots will be added here.

## Live Demo

Deployment coming soon.

## Future Improvements

- Barcode scanner integration
- Purchase order management
- Refund and credit note management
- Automated email notifications
- Multi-warehouse support
- Online payment gateway integration
- Automated integration testing

## Project Purpose

This project was developed as a full-stack developer
portfolio project to demonstrate practical skills in
frontend development, backend development, database
management, REST APIs, authentication, security,
and business application development.

GST calculations are implemented for demonstration.
The application has not been certified for statutory
GST compliance or production financial use.

## Developer

**Shivam Vishwakarma**

B.Sc. Information Technology

Aspiring Full Stack Developer

Skills:

- JavaScript
- TypeScript
- React.js
- Node.js
- Express.js
- MongoDB
- REST APIs
- Git and GitHub

---

Built with React, Node.js, Express.js and MongoDB.