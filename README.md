# Saffron & Hearth — Cloud Kitchen Management & Online Food Ordering System

A complete, production-ready **Cloud Kitchen Management + Online Food Ordering System** built with **React.js + Vite**, a **Core PHP REST API** running on **XAMPP Apache**, and **MySQL** as the single source of truth, with strict **Role-Based Access Control (RBAC)** across **Admin**, **Restaurant**, and **Customer** roles.

---

## 1. Project Overview & Features

- **Centralized Single-Source Menu (`menu_items` + `categories`):** One relational menu table powers Admin, Restaurant, and Customer interfaces. Updating a dish's price, description, availability, or image immediately updates every role.
- **Role-Based Access Control (RBAC):** Three roles (`admin`, `restaurant`, `customer`) enforced both in React (`ProtectedRoute`) and on every PHP API endpoint (`require_roles()`).
- **Customer Experience:** Public menu browsing, dish detail pages (`/menu/:id`), search and dietary filters, mandatory registration/login before ordering, slide-out `CartDrawer` + `/cart`, authoritative server-side checkout totals, live 7-step order tracking with server-calculated `Estimated Ready By` timestamps, and printable/downloadable historical invoices.
- **Restaurant Kitchen Portal:** Isolated per-kitchen order queue with 8–10s polling, status progression (`Order Placed → Order Received → Accepted → Started Preparing → Ready → Out for Delivery → Delivered` or `Cancelled`), preparation time estimator, kitchen pause/resume toggle, and invoice generation.
- **Admin Control Console:** 11 KPI dashboard cards, dynamic category and menu item CRUD with secure image uploads (`uploads/menu/`), soft deletion (`is_active = 0`) preserving historical invoices, cross-kitchen order monitoring, date-filtered revenue analytics & charts, account management, and `audit_logs`.

---

## 2. Tech Stack & Architecture

- **Frontend:** React 19, Vite, React Router DOM, Lucide Icons, Responsive CSS
- **Backend:** Core PHP 8.2+ REST API (PDO prepared statements, HMAC-SHA256 JWT in `HttpOnly` cookie, server-side `auth_tokens` revocation, CSRF validation)
- **Database:** MySQL 8.0+ / MariaDB 10.4+ (InnoDB, `utf8mb4`, foreign keys, indexes)
- **Local Web Server:** XAMPP Apache (`http://localhost/cloud_kitchen/backend/`)

```text
React + Vite (localhost:5173)
       │
       │ Vite proxy (/api -> Apache backend, /uploads -> Apache uploads)
       ▼
XAMPP Apache / PHP (http://localhost/cloud_kitchen/backend)
       │
       ▼
MySQL (localhost:3306 / cloud_kitchen)
```

---

## 3. Folder Structure

```text
C:\xampp\htdocs\cloud_kitchen\
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/       # Header, Footer, CategoryCard, CartDrawer, MenuCard, OrderCard, OrderTimeline, StatusBadge, InvoiceModal, Charts, Modal, Button, LoadingSpinner, EmptyState
│   │   ├── context/          # AuthContext, CartContext, ToastContext, contexts.js
│   │   ├── hooks/            # useAuth, useCart, useToast
│   │   ├── layouts/          # MainLayout, DashboardLayout
│   │   ├── pages/            # HomePage, MenuPage, MenuDetailPage, LoginPage, RegisterPage, UnauthorizedPage
│   │   │   ├── admin/        # AdminDashboardPage, AdminMenuPage, AdminOrdersPage, AdminRevenuePage, AdminUsersPage
│   │   │   ├── restaurant/   # RestaurantDashboardPage, RestaurantOrdersPage, RestaurantOrderDetailPage, RestaurantInvoicesPage
│   │   │   └── customer/     # CartPage, CheckoutPage, CustomerOrdersPage, CustomerOrderDetailPage, CustomerDashboardPage
│   │   ├── routes/           # ProtectedRoute
│   │   ├── services/         # api.js
│   │   └── styles/           # theme.css
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── api/
│   │   ├── auth/             # register.php, login.php, logout.php, me.php, forgot-password.php, reset-password.php
│   │   ├── admin/            # dashboard.php, categories/*, menu/*, orders/*, reports/revenue.php, users/*
│   │   ├── restaurant/       # dashboard.php, orders.php, orders/detail.php, orders/status.php, toggle-availability.php
│   │   ├── customer/         # cart.php, cart/manage.php, addresses.php, orders.php, orders/detail.php, orders/create.php
│   │   ├── menu/             # categories.php, items.php, item.php, restaurants.php
│   │   ├── orders/           # create.php (alias)
│   │   └── invoices/         # order.php, generate.php, download.php
│   ├── config/               # env.php, config.php, database.php
│   ├── helpers/              # response.php, security.php, validation.php, auth.php, upload.php, audit.php, order_helpers.php
│   ├── middleware/           # auth.php, rbac.php
│   ├── logs/
│   ├── .env.example
│   ├── .htaccess
│   ├── health.php
│   └── test-db.php
├── database/
│   ├── schema/               # 14 individual table DDL files
│   ├── schema.sql
│   └── seed.sql
├── uploads/
│   ├── menu/
│   └── invoices/
├── .gitignore
└── README.md
```

---

## 4. Local Startup (XAMPP Apache + MySQL + Vite)

1. **Start XAMPP Apache** from the XAMPP Control Panel (`Apache: ON`).
2. **Start MySQL** (`MySQL: ON` in XAMPP or your local MySQL 8.0 service on port `3306`).
3. **Create the `cloud_kitchen` database** and **import schema & seed data**:
   ```powershell
   # Using XAMPP MySQL CLI (or MySQL 8.0 CLI / phpMyAdmin at http://localhost/phpmyadmin)
   mysql -u root -p < database/schema.sql
   mysql -u root -p cloud_kitchen < database/seed.sql
   ```
4. **Configure backend database credentials:**
   - Copy `backend/.env.example` to `backend/.env` (ignored by Git).
   - Update `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, and `JWT_SECRET`:
     ```env
     APP_ENV=development
     DB_HOST=localhost
     DB_NAME=cloud_kitchen
     DB_USER=root
     DB_PASSWORD=your_mysql_password
     APP_URL=http://localhost/cloud_kitchen
     FRONTEND_URL=http://localhost:5173
     ```
5. **Verify PHP & Apache health before starting React:**
   - `http://localhost/cloud_kitchen/backend/health.php` → `{"success":true,"message":"Cloud Kitchen API is running"}`
   - `http://localhost/cloud_kitchen/backend/test-db.php` → `{"success":true,"message":"Database connection successful"}`
   - `http://localhost/cloud_kitchen/backend/api/menu/categories.php` → JSON list of categories
   - `http://localhost/cloud_kitchen/uploads/menu/chicken-biryani.svg` → Dish illustration loads (`200 OK`)
   *(Remember to delete or set `APP_ENV=production` to disable `backend/test-db.php` in production.)*
6. **Install and run the React frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
7. Open **`http://localhost:5173`**.

---

## 5. Vite Proxy & Apache Configuration

In `frontend/vite.config.js`:
- `/api` proxies to `http://localhost/cloud_kitchen/backend`
- `/uploads` proxies to `http://localhost/cloud_kitchen`

So a frontend call to `/api/menu/categories.php` resolves cleanly through XAMPP Apache to `C:\xampp\htdocs\cloud_kitchen\backend\api\menu\categories.php`, and `/uploads/menu/chicken-biryani.svg` resolves to `C:\xampp\htdocs\cloud_kitchen\uploads\menu\chicken-biryani.svg`.

---

## 6. Seeded Accounts & Customer Registration

| Role | Email | Password | Route |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@cloudkitchen.local` | `Admin@12345` | `/admin/dashboard` |
| **Restaurant** | `restaurant@cloudkitchen.local` | `Restaurant@12345` | `/restaurant/dashboard` |
| **Customer** | `customer@cloudkitchen.local` | `Customer@12345` | `/menu` & `/orders` |

Seed the three RBAC accounts with `php database/seed-users.php` (never stores plaintext passwords in SQL). Visitors can also register new Customer accounts at `/register`.

---

## 7. API Endpoints Summary

- **Diagnostics:** `GET /backend/health.php`, `GET /backend/test-db.php` (dev only)
- **Auth:** `POST /api/auth/register.php`, `POST /api/auth/login.php`, `POST /api/auth/logout.php`, `GET /api/auth/me.php`, `POST /api/auth/forgot-password.php`, `POST /api/auth/reset-password.php`
- **Public Shared Menu:** `GET /api/menu/categories.php`, `GET /api/menu/items.php`, `GET /api/menu/item.php?id=...`, `GET /api/menu/restaurants.php`
- **Customer (RBAC: `customer`):** `GET /api/customer/cart.php`, `POST /api/customer/cart/manage.php`, `GET/POST /api/customer/addresses.php`, `GET /api/customer/orders.php`, `GET /api/customer/orders/detail.php`, `POST /api/customer/orders/create.php` (alias: `POST /api/orders/create.php`)
- **Restaurant (RBAC: `restaurant`):** `GET /api/restaurant/dashboard.php`, `GET /api/restaurant/orders.php`, `GET /api/restaurant/orders/detail.php`, `POST /api/restaurant/orders/status.php`, `POST /api/restaurant/toggle-availability.php`
- **Invoices:** `GET /api/invoices/order.php`, `POST /api/invoices/generate.php`, `GET /api/invoices/download.php`
- **Admin (RBAC: `admin`):** `GET /api/admin/dashboard.php`, `GET/POST /api/admin/categories/*`, `GET/POST /api/admin/menu/*`, `GET /api/admin/orders/*`, `GET /api/admin/reports/revenue.php`, `GET/POST /api/admin/users/*`

---

## 8. Image Uploads & Invoice System

- **Menu Images:** Stored in `uploads/menu/` with relative paths saved in `menu_items.image_path` (e.g., `/uploads/menu/chicken-biryani.svg`). Admin uploads validate file size (`<= 5 MB`), magic-byte MIME type via `finfo` (`image/jpeg`, `image/png`, `image/webp` only), and image integrity via `getimagesize()`.
- **Invoices:** Generated into `invoices` with historical `order_items.unit_price`, tax, delivery fee, and discount snapshots so future menu price updates never mutate past invoices. Supports **View**, **Print**, and **Download**.

---

## 9. Security & Production Deployment

- **PDO Prepared Statements:** All SQL queries use bound parameters (`ATTR_EMULATE_PREPARES => false`).
- **Passwords & Sessions:** `password_hash(..., PASSWORD_BCRYPT)` + `password_verify()`. JWTs stored in `HttpOnly` `SameSite=Lax` cookies, backed by `auth_tokens` for server-side revocation and `X-CSRF-Token` validation on cookie mutations.
- **No Client Trust:** Prices, order totals, user IDs, and roles are always resolved/enforced by PHP against MySQL.
- **Deployment (Apache / Hostinger / cPanel / VPS):**
  1. Run `cd frontend && npm run build` and deploy `frontend/dist/` as the web root.
  2. Expose `backend/api` under `/api` and `uploads/` under `/uploads`.
  3. Set `APP_ENV=production`, `COOKIE_SECURE=true` (over HTTPS), explicit `FRONTEND_URL`, and a random 64+ character `JWT_SECRET` in `backend/.env`.
  4. Remove or keep `backend/test-db.php` blocked (`APP_ENV=production` returns `403`).

---

## 10. Troubleshooting Guide

| Issue | Likely Cause & Fix |
| :--- | :--- |
| **Apache not running** | Start Apache in XAMPP Control Panel (`Apache: ON`). Ensure port `80` is not blocked by IIS or Skype, then visit `http://localhost/cloud_kitchen/backend/health.php`. |
| **MySQL not running** | Start MySQL in XAMPP Control Panel (or check Windows Services if MySQL 8.0 is installed on port `3306`). Verify port `3306` is listening. |
| **Wrong database name** | Confirm `DB_NAME=cloud_kitchen` in `backend/.env` matches the database created by `database/schema.sql`. |
| **Wrong database password** | If MySQL root has a password (common with standalone MySQL 8.0), set `DB_PASSWORD=your_password` in `backend/.env`. Check `backend/logs/app.log` for exact PDO error messages. |
| **PDO MySQL disabled** | Open `C:\xampp\php\php.ini`, uncomment `extension=pdo_mysql` and `extension=fileinfo`, and restart Apache. Verify via `/backend/test-db.php`. |
| **404 on `/api/...`** | Verify the project folder name in `C:\xampp\htdocs\` matches the target in `frontend/vite.config.js` (`http://localhost/cloud_kitchen/backend`). |
| **500 PHP error** | Check `backend/logs/app.log` and `C:\xampp\apache\logs\error.log` (`error_log()` logs every exception without exposing internals to the browser). |
| **Broken image URL** | Ensure `menu_items.image_path` starts with `/uploads/menu/...` (not `http://127.0.0.1:8000/...`) and Vite proxies `/uploads` to `http://localhost/cloud_kitchen`. |
| **CORS issue** | Use Vite at `http://localhost:5173` so requests go through the Vite proxy, or set `FRONTEND_URL` in `backend/.env` to match your frontend origin. |
| **Vite proxy issue (`ECONNREFUSED`)** | Confirm `frontend/vite.config.js` proxies `/api` to `http://localhost/cloud_kitchen/backend` (not `127.0.0.1:8000`) and Apache is running. |
