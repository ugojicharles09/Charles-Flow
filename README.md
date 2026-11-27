# Charlex Flow

**Your Business. One Smooth Flow.**

Charlex Flow is a full-stack SaaS business operations platform built for small businesses, entrepreneurs, freelancers, and growing teams. It unifies customer management, product & service catalogs, order fulfillment, appointment bookings, PDF invoicing, analytics, and multi-tenant workspace isolation into a single application.

---

## Architecture Overview

- **Frontend (`/client`)**: React 19, Vite, Tailwind CSS v4, React Router, Lucide Icons, Recharts, Axios, jsPDF.
- **Backend (`/server`)**: Node.js, Express.js REST API, Mongoose ODM, MongoDB, JWT + HttpOnly Cookie Authentication, `bcryptjs` password hashing, rate limiting, and input sanitization.
- **Entry Point (`/server.ts`)**: Unified server booting MongoDB, Express API routes (`/api/*`), and Vite dev middleware (or production `dist/` static build) on port `3000`.

### Project Structure

```text
├── client/src/
│   ├── components/     # Shared UI primitives (Logo, Modal, StatusText, Route guards)
│   ├── context/        # AuthContext (in-memory JWT + cookie restore), ToastContext
│   ├── hooks/          # Custom hooks (useDebounce)
│   ├── layouts/        # Responsive DashboardLayout (sidebar, mobile drawer, search, notifications)
│   ├── pages/          # Landing, Auth, Dashboard, Customers, Products, Orders, Bookings, Invoices, Analytics, Notifications, Settings, Admin
│   └── services/       # Axios client and jsPDF invoice generator
├── server/
│   ├── config/         # Environment and MongoDB/Mongoose connection
│   ├── controllers/    # REST business logic controllers
│   ├── middleware/     # JWT/cookie auth, RBAC, rate limiting, error handling
│   ├── models/         # Mongoose schemas (User, Business, Customer, Product, Order, Booking, Invoice, Notification, ActivityLog)
│   ├── routes/         # Express route definitions
│   └── utils/          # Input sanitization, notification sync, sample workspace seeding
└── server.ts           # Main application entry point
```

---

## Installation & Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables** (optional for local preview):
   Copy `.env.example` to `.env` and fill in values as needed:
   - `PORT`: Server port (defaults to `3000`).
   - `MONGODB_URI`: Optional MongoDB connection string (e.g., MongoDB Atlas or local `mongod`). If omitted, Charlex Flow automatically boots a local MongoDB instance backed by `.mongodb-data/`.
   - `JWT_SECRET`: Secret key for signing JWT session tokens. If omitted in preview, a secure random secret is generated in memory at startup.
   - `APP_URL`: Public application URL for CORS allowlisting.
   - `ADMIN_EMAIL` / `ADMIN_INITIAL_PASSWORD`: Optional platform administrator bootstrap credentials. Alternatively, use the **First-run Platform Admin Setup** option on `/login` before an admin exists.

3. **Run in development**:
   ```bash
   npm run dev
   ```
   The app and API will be served together at `http://localhost:3000`.

4. **Build and run in production**:
   ```bash
   npm run build
   npm start
   ```

---

## Deploying from GitHub (Render, Railway, Vercel, VPS)

1. **Render / Railway / Fly.io / VPS (Full-Stack Node)**:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start` (`node server.ts`, requires Node 22+)
   - **Recommended Environment Variables**:
     - `NODE_ENV=production`
     - `MONGODB_URI` (e.g., MongoDB Atlas connection string — required if your host lacks MongoDB shared libraries)
     - `JWT_SECRET` (random 32+ char string)

2. **Vercel (Static Frontend + Serverless API)**:
   - Included `vercel.json` and `api/index.js` automatically route `/api/*` to Express and SPA routes to `dist/index.html`.
   - Set `MONGODB_URI` and `JWT_SECRET` in Vercel Project Environment Variables (required on serverless platforms).

3. **Separate Frontend & Backend Hosting**:
   - Set `VITE_API_URL` on the frontend build to your backend URL (e.g., `https://api.yourdomain.com`).
   - Set `CORS_ORIGINS` on the backend to your frontend origin (e.g., `https://app.yourdomain.com`).

---

## Core Capabilities

- **Multi-Tenant Workspace Isolation**: Every business record (`Customer`, `Product`, `Order`, `Booking`, `Invoice`, `Notification`) is scoped by `businessId` and verified server-side.
- **Inventory-Safe Order Fulfillment**: Order totals and discounts are computed server-side; product stock is deducted atomically once when an order transitions to `Completed`.
- **PDF Invoice Generation**: Generate invoices from existing orders or custom line items, track `Paid` / `Unpaid` / `Overdue` statuses, and export formatted PDFs.
- **Platform Administrator Console**: Dedicated `/admin` dashboard protected by `role: 'admin'` to monitor users, workspaces, and suspend or activate accounts.
