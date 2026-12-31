# Sera Place — AI-Powered E-commerce Backend

### A scalable, feature-rich e-commerce backend powering the Sera Place platform.

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Mongoose](https://img.shields.io/badge/Mongoose-880000?style=flat-square&logo=mongoose&logoColor=white)

## Overview

**Sera Place Backend** is the server-side application powering the Sera Place e-commerce platform. It provides a structured REST API for managing products, customers, orders, payments, inventory, courier operations, analytics, and business finances.

Built with Node.js, Express.js, TypeScript, MongoDB, and Mongoose, the system follows a modular architecture designed for maintainability, scalability, and reliable business operations.

It also integrates AI-powered customer assistance, payment processing, and third-party courier services to support the complete e-commerce workflow.

## Key Features

### Authentication & Authorization
- JWT-based authentication.
- Secure password hashing with bcrypt.
- Role-based access control.
- Customer, Seller, Admin, and Super Admin roles.
- Protected API routes.

### Product & Inventory Management
- Complete product CRUD operations.
- Product categories and product variants.
- Color and size variant management.
- Product image and information management.
- Inventory and stock management.

### Shopping Experience
- Shopping cart management.
- Wishlist functionality.
- Product reviews and ratings.
- Order creation and management.
- Order items and order status tracking.

### Order & Delivery Management
- Order lifecycle management.
- Stock handling and order updates.
- Steadfast courier integration.
- Courier booking and consignment tracking.
- Customer fraud-check information.
- Courier balance and withdrawal management.

### Payment Integration
- Stripe payment integration.
- Payment webhook handling.
- Payment record management.

### AI-Powered Chatbot
- Google Gemini AI integration.
- AI-powered product assistance.
- Customer conversation handling.
- Quick reply functionality.
- Lead management.

### Analytics & Dashboard
- Business analytics.
- Dashboard statistics.
- Sales and order insights.
- Operational reporting.

### Financial Management
- Investor payment records.
- Monthly fixed cost management.
- Personal financial entries.
- Shipment expense tracking.
- Steadfast withdrawal records.
- Wholesale transaction management.

### Hero & Content Management
- Homepage hero content management.
- Dynamic content management.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| TypeScript | Type-safe development |
| MongoDB Atlas | NoSQL database |
| Mongoose | MongoDB ODM |
| JWT | Authentication |
| bcrypt | Password hashing |
| Google Gemini AI | AI chatbot |
| Stripe | Payment processing |
| Steadfast API | Courier integration |
| Node Cron | Scheduled tasks |
| Zod / Validation | Request validation where implemented |
| pnpm | Package management |
| tsup | Production bundling |

---

## Project Architecture

The backend follows a modular architecture. Each business domain has its own routes, controllers, services, interfaces, and Mongoose models where applicable.

```text
src/
├── app/
│   ├── config/
│   │
│   ├── middlewares/
│   │
│   ├── modules/
│   │   ├── user/
│   │   ├── category/
│   │   ├── products/
│   │   ├── cart/
│   │   ├── wishlist/
│   │   ├── orders/
│   │   ├── reviews/
│   │   ├── hero-management/
│   │   ├── payment/
│   │   ├── steadfast-booking/
│   │   ├── chatbot/
│   │   ├── analytics/
│   │   ├── dashboard-analytics/
│   │   └── accounts/
│   │       ├── investor-payment/
│   │       ├── monthly-cost/
│   │       ├── personal/
│   │       ├── shipment/
│   │       ├── steadfast-withdrawal/
│   │       └── wholesale/
│   │
│   └── ...
│
├── server.ts
│
└── ...
```

### Module Structure

A typical module is organized into separate files:

```text
module/
├── module.model.ts
├── module.interface.ts
├── module.controller.ts
├── module.service.ts
└── module.route.ts
```

This separation keeps database models, business logic, request handling, and API routing organized.

---

## Database Architecture

Sera Place uses **MongoDB Atlas** as its primary database and **Mongoose** for data modeling and database operations.

The database contains collections for:

- Users
- Categories
- Products
- Product Color Variants
- Product Size Variants
- Carts
- Wishlists
- Orders
- Order Items
- Reviews
- Hero Content
- Payments
- Leads
- Investor Payments
- Monthly Costs
- Personal Entries
- Shipment Records
- Steadfast Withdrawals
- Wholesale Records

Relationships between documents are managed using application-level identifiers and references.

---

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js 20+
- pnpm
- MongoDB Atlas account or a local MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd <PROJECT_DIRECTORY>
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root.

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret
```

Add the required API credentials for enabled integrations, such as Gemini AI, Stripe, and Steadfast, using the variable names expected by the application.

**Never commit your `.env` file or expose API credentials.**

### 4. Run Development Server

```bash
pnpm dev
```

### 5. Build for Production

```bash
pnpm build
```

### 6. Run Production Server

```bash
pnpm start
```

---

## Available Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start development server |
| `pnpm build` | Build the application |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |

---

## API Overview

The backend exposes RESTful API endpoints for different business modules.

| Module | Functionality |
|---|---|
| User | Registration, login, profile, user management |
| Category | Category management |
| Products | Product and variant management |
| Cart | Shopping cart operations |
| Wishlist | Wishlist operations |
| Orders | Order creation and management |
| Reviews | Product reviews and ratings |
| Payments | Payment processing and webhooks |
| Steadfast | Courier booking and tracking |
| Chatbot | AI-powered customer assistance |
| Analytics | Business analytics |
| Dashboard | Dashboard statistics |
| Accounts | Financial and expense management |
| Hero Management | Homepage content management |

For exact endpoint paths, HTTP methods, request bodies, and response formats, refer to the corresponding module routes in the source code.

---

## Integrations

### Google Gemini AI
Provides AI-powered customer assistance and product-related conversations.

### Stripe
Handles payment processing and payment webhook events.

### Steadfast Courier
Supports courier booking, consignment management, balance information, and delivery-related operations.

---

## Security

- JWT-based authentication.
- Password hashing with bcrypt.
- Role-based authorization.
- Environment-based secret management.
- Protected business operations.
- Server-side request validation where implemented.

---

## Development & Deployment

The project uses TypeScript for development and tsup for production bundling.

Recommended deployment requirements:

- Node.js-compatible hosting environment.
- MongoDB Atlas database.
- Production environment variables.
- Secure HTTPS configuration.
- Proper CORS configuration.

---

## Project Information

**Project:** Sera Place Backend

**Architecture:** Modular REST API

**Database:** MongoDB Atlas

**ODM:** Mongoose

**Language:** TypeScript

**Package Manager:** pnpm

**License:** ISC

---

## Author

**Md Meherab Hossain Munna**

AI-Powered Full Stack Web Developer

- GitHub: [MAHIR-DEVES](https://github.com/MAHIR-DEVES)
- LinkedIn: [mahir36](https://www.linkedin.com/in/mahir36/)

---

  Built with ❤️ for Sera Place.
