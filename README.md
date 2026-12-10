
# 📦 StockFlow Pro

A full-stack Inventory and Billing Management System
built using the MERN Stack with TypeScript.

## 🌐 Live Demo

- Frontend: https://stock-flow-pro-eight.vercel.app
- Backend: https://stockflow-pro-backend.onrender.com

## ✨ Key Features

- Interactive Dashboard
- Product Management
- Category Management
- Supplier Management
- Customer Management
- Inventory Tracking
- Stock IN / Stock OUT
- Low Stock Alerts
- GST Billing and Invoice Generation
- Printable Invoices
- Outstanding Payment Collection
- Invoice Cancellation
- Sales and Profit Reports
- CSV Report Export
- Admin Approval System
- User Management
- Role-Based Access Control
- Responsive Mobile-Friendly Design

## 🛠️ Technology Stack

### Frontend

- React.js
- TypeScript
- Tailwind CSS
- Vite
- Axios
- React Router
- Recharts
- Lucide React

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- Helmet
- Express Rate Limit

### Deployment

- Vercel - Frontend
- Render - Backend
- MongoDB Atlas - Database
- GitHub - Version Control

## 🔐 Security Features

- JWT Authentication
- Password Hashing
- Admin and Staff Permissions
- Administrator Approval for New Users
- Protected API Routes
- Account Activation and Deactivation
- API Rate Limiting
- CORS Configuration
- Environment Variable Protection

## 📂 Project Structure

    StockFlow-Pro/
    ├── backend/
    │   ├── config/
    │   ├── controllers/
    │   ├── middleware/
    │   ├── models/
    │   ├── routes/
    │   ├── utils/
    │   └── server.js
    ├── frontend/
    │   ├── src/
    │   │   ├── components/
    │   │   ├── context/
    │   │   ├── layouts/
    │   │   ├── pages/
    │   │   ├── services/
    │   │   └── types/
    │   └── package.json
    └── README.md

## 🚀 Local Installation

### Clone Repository

    git clone https://github.com/satyam7vishwakarma/StockFlow-Pro.git
    cd StockFlow-Pro

### Backend Setup

    cd backend
    npm install

Create a .env file using .env.example as a reference.

Configure MongoDB, JWT secret and frontend URL.

MongoDB must support transactions through a replica
set or MongoDB Atlas.

    npm run dev

### Frontend Setup

Open another terminal:

    cd frontend
    npm install

Create a .env file:

    VITE_API_URL=http://localhost:5000/api

Start the frontend:

    npm run dev

## 👥 User Roles

### Admin

- Manage products and inventory
- Manage suppliers and customers
- Generate invoices
- View financial reports
- Approve and deactivate staff accounts

### Staff

- Access permitted inventory information
- Manage permitted customer information
- Generate sales invoices
- View permitted sales records

New users require administrator approval.

## 📌 Future Enhancements

- Multi-business support
- Barcode scanner integration
- Email notifications
- Automated inventory alerts
- Advanced analytics
- Online payment integration

## ⚠️ Project Notice

This project is developed for educational and
professional portfolio purposes.

GST calculations are demonstration features and
are not certified for commercial tax compliance.

Payment collection records payments manually.
No real payment gateway is integrated.

The backend uses free hosting and may take
additional time to respond after inactivity.

## 👨‍💻 Developer

**Shivam Vishwakarma**

Full Stack Developer | MERN Stack

GitHub: https://github.com/satyam7vishwakarma

---

Built with React, TypeScript, Node.js and MongoDB.
