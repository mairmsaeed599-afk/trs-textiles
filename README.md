# TRS TEXTILES — Full-Stack E-Commerce Platform

Complete full-stack e-commerce storefront, AI Fabric Concierge, and 15-module Admin Studio for **TRS TEXTILES**, built with React 19, TypeScript, Tailwind CSS v4, Vite, Node.js, Express.js, **MongoDB (Mongoose)**, Nodemailer, and Google Gemini AI (`@google/genai`).

## Prerequisites

- **Node.js v20+** (v22 recommended)
- **MongoDB** (free **MongoDB Atlas** cluster or local MongoDB server)
- **VS Code** (recommended)

## Quick Start in VS Code

1. Unzip `TRS.zip` and open the extracted folder in **VS Code**.
2. Open the integrated terminal (`Ctrl + \`` or `Cmd + \``) and install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your environment variables:
   ```bash
   cp .env.example .env
   ```
   At minimum, set your MongoDB connection string in `.env`:
   ```env
   MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/trs_textiles?retryWrites=true&w=majority"
   ```
4. Start the full-stack development server (Express API + Vite frontend on port 3000):
   ```bash
   npm run dev
   ```
5. Open your browser to:
   - **Storefront:** `http://localhost:3000`
   - **Admin Dashboard:** `http://localhost:3000/admin` (intentionally hidden from public storefront links)

On first launch with a connected MongoDB database, TRS TEXTILES automatically seeds starter catalog data if empty: 3 main categories (**Men**, **Women**, **Kids**), **38 fabric subcategories with unique studio thumbnails**, 4 house brands, **23 products with unique studio imagery**, 3 hero banners, starter coupons, reviews, and store settings.

## Production Environment Variables (`.env`)

Before deploying live to a domain/VPS/hosting provider (Render, Railway, DigitalOcean, VPS, etc.), configure these in `.env`:

- `NODE_ENV=production`
- `MONGODB_URI` — MongoDB Atlas or local MongoDB connection URI (required).
- `AUTH_SECRET` — long random secret (32+ bytes) so HttpOnly login sessions stay valid across server restarts.
- `GEMINI_API_KEY` — Google Gemini API key to power the floating **TRS AI Fabric Concierge**.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — enables automated emails for order confirmations, admin new-order alerts, order status updates, password reset codes, and contact form notifications.
- *(Optional)* `ADMIN_EMAIL` & `ADMIN_PASSWORD` — pre-seeds the administrator account automatically (otherwise claim your admin account once on `/admin`).

## Production Build & Launch

```bash
npm run build
NODE_ENV=production npx tsx server.ts
```

*(On Node.js v22.6+, you can also run `NODE_ENV=production npm start` directly. The server listens on `PORT` or `3000` by default.)*

## Key Features Included

- **MongoDB + Mongoose Persistence**: 15 structured collections with automatic numeric sequence IDs, sanitized query filters, and automatic first-run seeding.
- **Security & Auth**: Persistent HttpOnly cookie sessions, CSRF protection, scrypt password hashing, IP rate limiting on auth/checkout/forms/AI concierge, and strict admin RBAC.
- **Storefront & Visual Assets**: 38 unique subcategory studio fabric pictures (`src/assets/images/subcategories/`), 23 unique product lookbook images (`src/assets/images/`), product image lightbox zoom, Size Chart & Unstitched Cutting Guide modal, dual floating **AI Fabric Concierge + Official WhatsApp** dock, catalog search/filter/pagination, persistent guest & account cart/wishlist, dynamic `/sitemap.xml` & `/robots.txt`, and newsletter signup.
- **Checkout & Orders**: Configurable payment methods (COD, Bank Transfer, JazzCash/EasyPaisa, optional Card Gateway), transaction reference & payment receipt screenshot upload, contact-verified order tracking, printable Order Invoice / Packing Slip, and customer self-service cancellation for pending orders with automatic stock restoration.
- **15-Module Admin Studio (`/admin`)**: Full catalog, subcategory image uploader, inventory, order & payment receipt review, customer, review moderation, inquiry, newsletter CSV export, store/social/payment/analytics settings management, and **Download Project ZIP** export.
