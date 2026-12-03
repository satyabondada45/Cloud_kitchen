# Cloud Kitchen Database Documentation (`cloud_kitchen`)

This directory documents the existing relational MySQL schema (`InnoDB`, `utf8mb4_unicode_ci`) for the **Cloud Kitchen Management & Online Ordering System**.

---

## Schema Tree

```text
cloud_kitchen
│
├── roles
│   └── Defines canonical RBAC roles (admin, restaurant, customer)
│
├── users
│   └── Central user authentication/account table for all RBAC roles
│
├── auth_tokens
│   └── Server-side JWT session revocation and CSRF token store
│
├── restaurant_profiles
│   └── Restaurant-specific cloud kitchen branch details and availability
│
├── customer_addresses
│   └── Saved customer delivery addresses
│
├── categories
│   └── Dynamic menu categories managed by Admin
│
├── menu_items
│   └── Single shared menu source of truth used by Admin, Restaurant, and Customer
│
├── cart_items
│   └── Authenticated customer shopping cart joined with live menu_items prices
│
├── orders
│   └── Customer orders, pricing totals, and lifecycle timestamps
│
├── order_items
│   └── Individual order line items preserving historical unit_price snapshots
│
├── order_status_history
│   └── Immutable audit timeline of every order status change
│
├── invoices
│   └── Historical order invoice/bill snapshots preserving purchase-time pricing
│
├── payments
│   └── Payment transaction ledger (COD, UPI, Card, Netbanking)
│
└── audit_logs
    └── Audit trail for administrative and kitchen actions
```

---

## Files in This Directory

- `database/schema/<table_name>.sql`: Exact `SHOW CREATE TABLE` DDL for each existing table (`roles`, `users`, `auth_tokens`, `restaurant_profiles`, `customer_addresses`, `categories`, `menu_items`, `cart_items`, `orders`, `order_items`, `order_status_history`, `invoices`, `payments`, `audit_logs`).
- `database/schema.sql`: Complete combined schema matching the live `cloud_kitchen` database.
- `database/seed-users.php`: Idempotent PHP seeding script that reads live `roles` IDs, hashes development passwords using `password_hash(..., PASSWORD_DEFAULT)`, and creates the three RBAC accounts (`admin@cloudkitchen.local`, `restaurant@cloudkitchen.local`, `customer@cloudkitchen.local`) without duplicates.
- `database/seed.sql`: Optional SQL development catalog & demo data script.

---

## Seeding Sample RBAC Users Safely

Run from the project root (`C:\xampp\htdocs\cloud_kitchen\`):

```powershell
C:\xampp\php\php.exe database\seed-users.php
```

Or open in your browser during local development (`APP_ENV=development`):

```text
http://localhost/cloud_kitchen/database/seed-users.php
```
