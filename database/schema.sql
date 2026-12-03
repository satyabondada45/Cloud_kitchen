-- ============================================================================
-- Cloud Kitchen Management & Online Ordering System
-- Complete Existing MySQL Schema (Exported via SHOW CREATE TABLE)
-- Database: cloud_kitchen | Engine: InnoDB | Charset: utf8mb4
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `cloud_kitchen`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `cloud_kitchen`;

SET FOREIGN_KEY_CHECKS = 0;

-- Table: roles (Defines canonical RBAC roles (admin, restaurant, customer))
CREATE TABLE `roles` (
  `id` tinyint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key for role',
  `slug` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Machine identifier: admin, restaurant, customer',
  `name` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Human-readable role title',
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Summary of role permissions',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_roles_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='System RBAC roles';

-- Table: users (Centralized user authentication and account table for all RBAC roles)
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key for user',
  `role_id` tinyint unsigned NOT NULL COMMENT 'Foreign key to roles.id',
  `role` enum('admin','restaurant','customer') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Denormalized indexed role slug for fast RBAC checks',
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Full name of the user',
  `email` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Unique login email address',
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Contact phone number',
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Bcrypt/Argon2 password hash created via password_hash()',
  `status` enum('active','inactive','suspended') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active' COMMENT 'Account lifecycle status',
  `reset_token_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Hashed password reset token for recovery flow',
  `reset_token_expires_at` datetime DEFAULT NULL COMMENT 'Expiry timestamp for password reset token',
  `last_login_at` datetime DEFAULT NULL COMMENT 'Timestamp of most recent successful login',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Account registration timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Account update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_status` (`status`),
  KEY `idx_users_phone` (`phone`),
  KEY `idx_users_role_id` (`role_id`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Centralized user accounts for all RBAC roles';

-- Table: auth_tokens (Tracks active/revoked JWT token IDs and CSRF tokens per session)
CREATE TABLE `auth_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `user_id` bigint unsigned NOT NULL COMMENT 'Owner user ID',
  `token_id` char(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Unique JWT jti identifier (SHA-256 hex)',
  `csrf_token` char(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Associated CSRF protection token',
  `user_agent` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Client user agent string',
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Client IP address at login',
  `expires_at` datetime NOT NULL COMMENT 'Token expiration timestamp',
  `revoked_at` datetime DEFAULT NULL COMMENT 'Set when user logs out or session is invalidated',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Token issuance timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_auth_tokens_jti` (`token_id`),
  KEY `idx_auth_tokens_user_id` (`user_id`),
  KEY `idx_auth_tokens_expires` (`expires_at`),
  CONSTRAINT `fk_auth_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Server-side session/JWT revocation store';

-- Table: restaurant_profiles (Cloud kitchen branch profiles linked to restaurant accounts)
CREATE TABLE `restaurant_profiles` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key for restaurant profile',
  `user_id` bigint unsigned NOT NULL COMMENT 'Assigned restaurant manager account in users.id',
  `kitchen_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Display name of the cloud kitchen outlet',
  `tagline` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Short culinary tagline for invoices and storefront',
  `address_line1` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Street address line 1',
  `address_line2` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Street address line 2',
  `city` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'City name',
  `state` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'State or province',
  `postal_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Postal / PIN code',
  `contact_phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Kitchen dispatch phone number',
  `contact_email` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Kitchen support email',
  `gst_number` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Tax / GST registration number printed on invoices',
  `opening_time` time NOT NULL DEFAULT '09:00:00' COMMENT 'Daily kitchen opening time',
  `closing_time` time NOT NULL DEFAULT '23:00:00' COMMENT 'Daily kitchen closing time',
  `is_accepting_orders` tinyint(1) NOT NULL DEFAULT '1' COMMENT '1 if kitchen is currently accepting incoming orders',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_restaurant_user` (`user_id`),
  KEY `idx_restaurant_accepting` (`is_accepting_orders`),
  CONSTRAINT `fk_restaurant_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Cloud kitchen outlets and operational details';

-- Table: customer_addresses (Saved delivery addresses belonging to authenticated customers)
CREATE TABLE `customer_addresses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key for saved address',
  `user_id` bigint unsigned NOT NULL COMMENT 'Customer user ID',
  `label` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Home' COMMENT 'Address label (Home, Work, Other)',
  `recipient_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Recipient full name',
  `recipient_phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Recipient contact phone',
  `address_line1` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Flat / House / Street line 1',
  `address_line2` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Apartment / Area line 2',
  `landmark` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Nearby landmark for rider guidance',
  `city` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'City',
  `state` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'State',
  `postal_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'PIN / Postal code',
  `is_default` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 if this is the customer default delivery address',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  KEY `idx_customer_addresses_user` (`user_id`),
  KEY `idx_customer_addresses_default` (`user_id`,`is_default`),
  CONSTRAINT `fk_customer_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Customer delivery addresses';

-- Table: categories (Dynamic menu categories managed by Admin)
CREATE TABLE `categories` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key for menu category',
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Category display name (e.g., Starters, Biryani)',
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'URL-friendly unique slug',
  `description` text COLLATE utf8mb4_unicode_ci COMMENT 'Short editorial description of the category',
  `display_order` int NOT NULL DEFAULT '0' COMMENT 'Sort priority on menu and homepage',
  `is_active` tinyint(1) NOT NULL DEFAULT '1' COMMENT '1 = visible and active, 0 = soft-disabled',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_categories_name` (`name`),
  UNIQUE KEY `uk_categories_slug` (`slug`),
  KEY `idx_categories_active_order` (`is_active`,`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Centralized menu categories';

-- Table: menu_items (Single centralized source of truth for dishes across Admin, Restaurant, Customer)
CREATE TABLE `menu_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key for menu item',
  `category_id` int unsigned NOT NULL COMMENT 'Foreign key to categories.id',
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Dish name displayed across Admin, Restaurant, Customer',
  `slug` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Unique URL-friendly identifier',
  `description` text COLLATE utf8mb4_unicode_ci COMMENT 'Culinary description and ingredients summary',
  `price` decimal(10,2) NOT NULL COMMENT 'Authoritative current selling price in INR',
  `image_path` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Relative path to uploaded image under /uploads/menu/',
  `dietary_type` enum('veg','non_veg','vegan','egg') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'veg' COMMENT 'Dietary classification',
  `prep_time_minutes` smallint unsigned NOT NULL DEFAULT '20' COMMENT 'Standard kitchen preparation time in minutes',
  `is_available` tinyint(1) NOT NULL DEFAULT '1' COMMENT '1 = currently orderable, 0 = Currently Unavailable',
  `is_featured` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = highlighted on customer homepage',
  `is_active` tinyint(1) NOT NULL DEFAULT '1' COMMENT '1 = active item, 0 = soft-deleted (preserves historical orders)',
  `created_by` bigint unsigned DEFAULT NULL COMMENT 'Admin user who created the item',
  `updated_by` bigint unsigned DEFAULT NULL COMMENT 'Admin user who last updated the item',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_menu_items_slug` (`slug`),
  KEY `idx_menu_items_category` (`category_id`),
  KEY `idx_menu_items_active_avail` (`is_active`,`is_available`),
  KEY `idx_menu_items_featured` (`is_featured`,`is_active`),
  KEY `idx_menu_items_dietary` (`dietary_type`),
  KEY `fk_menu_items_created_by` (`created_by`),
  KEY `fk_menu_items_updated_by` (`updated_by`),
  CONSTRAINT `fk_menu_items_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_menu_items_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_menu_items_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Centralized menu catalog (shared across Admin, Restaurant, Customer)';

-- Table: cart_items (Server-side persistent cart for authenticated customers)
CREATE TABLE `cart_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `user_id` bigint unsigned NOT NULL COMMENT 'Authenticated customer user ID',
  `menu_item_id` bigint unsigned NOT NULL COMMENT 'Referenced menu item ID',
  `quantity` int unsigned NOT NULL DEFAULT '1' COMMENT 'Requested item quantity',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Added to cart timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last quantity update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cart_user_item` (`user_id`,`menu_item_id`),
  KEY `idx_cart_user` (`user_id`),
  KEY `fk_cart_menu_item` (`menu_item_id`),
  CONSTRAINT `fk_cart_menu_item` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cart_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Persistent authenticated customer cart';

-- Table: orders (Customer orders, pricing snapshots, and kitchen lifecycle timestamps)
CREATE TABLE `orders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Internal auto-increment primary key',
  `order_number` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Human-readable unique order code (e.g., ORD10001)',
  `customer_id` bigint unsigned NOT NULL COMMENT 'Customer user ID (users.id)',
  `restaurant_id` bigint unsigned NOT NULL COMMENT 'Assigned cloud kitchen outlet (restaurant_profiles.id)',
  `address_id` bigint unsigned DEFAULT NULL COMMENT 'Reference to saved customer_addresses.id if used',
  `customer_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Snapshot of customer recipient name at order time',
  `customer_phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Snapshot of customer contact phone at order time',
  `delivery_address` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Full formatted delivery address snapshot at order time',
  `special_instructions` text COLLATE utf8mb4_unicode_ci COMMENT 'Optional culinary or delivery instructions',
  `subtotal` decimal(10,2) NOT NULL COMMENT 'Authoritative sum of order_items subtotals',
  `tax_rate` decimal(5,2) NOT NULL DEFAULT '5.00' COMMENT 'Tax percentage applied at checkout',
  `tax_amount` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT 'Calculated tax amount',
  `delivery_fee` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT 'Calculated delivery charge',
  `discount_amount` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT 'Discount applied at checkout',
  `grand_total` decimal(10,2) NOT NULL COMMENT 'Final authoritative payable total',
  `payment_method` enum('cod','upi','card','netbanking') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cod' COMMENT 'Selected payment method',
  `payment_status` enum('pending','paid','failed','refunded') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' COMMENT 'Current payment status',
  `status` enum('order_placed','order_received','accepted','started_preparing','ready','out_for_delivery','delivered','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'order_placed' COMMENT 'Current kitchen & delivery lifecycle status',
  `estimated_prep_minutes` smallint unsigned DEFAULT NULL COMMENT 'Kitchen-specified preparation duration in minutes',
  `estimated_ready_at` datetime DEFAULT NULL COMMENT 'Authoritative server timestamp: accepted_at + estimated_prep_minutes',
  `cancellation_reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Reason provided if order was cancelled',
  `cancelled_by` bigint unsigned DEFAULT NULL COMMENT 'User who cancelled the order',
  `order_date` date NOT NULL COMMENT 'Server calendar date of booking for fast reporting',
  `order_time` time NOT NULL COMMENT 'Server wall-clock time of booking',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Order placement timestamp',
  `received_at` datetime DEFAULT NULL COMMENT 'Timestamp when restaurant marked order received',
  `accepted_at` datetime DEFAULT NULL COMMENT 'Timestamp when restaurant accepted order',
  `preparing_at` datetime DEFAULT NULL COMMENT 'Timestamp when kitchen started preparing',
  `ready_at` datetime DEFAULT NULL COMMENT 'Timestamp when order became ready for dispatch',
  `delivery_at` datetime DEFAULT NULL COMMENT 'Timestamp when order went out for delivery',
  `completed_at` datetime DEFAULT NULL COMMENT 'Timestamp when order was delivered/completed',
  `cancelled_at` datetime DEFAULT NULL COMMENT 'Timestamp when order was cancelled',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last record update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_orders_number` (`order_number`),
  KEY `idx_orders_customer` (`customer_id`,`created_at`),
  KEY `idx_orders_restaurant_status` (`restaurant_id`,`status`),
  KEY `idx_orders_status` (`status`),
  KEY `idx_orders_date` (`order_date`),
  KEY `idx_orders_payment_status` (`payment_status`),
  KEY `fk_orders_address` (`address_id`),
  KEY `fk_orders_cancelled_by` (`cancelled_by`),
  CONSTRAINT `fk_orders_address` FOREIGN KEY (`address_id`) REFERENCES `customer_addresses` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_cancelled_by` FOREIGN KEY (`cancelled_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_orders_restaurant` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurant_profiles` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Customer food orders and kitchen lifecycle timestamps';

-- Table: order_items (Normalized order line items preserving historical unit_price snapshots)
CREATE TABLE `order_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `order_id` bigint unsigned NOT NULL COMMENT 'Parent order ID (orders.id)',
  `menu_item_id` bigint unsigned NOT NULL COMMENT 'Referenced menu item (menu_items.id)',
  `item_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Snapshot of dish name at purchase time',
  `item_image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Snapshot of dish image path at purchase time',
  `dietary_type` enum('veg','non_veg','vegan','egg') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'veg' COMMENT 'Snapshot of dietary classification',
  `quantity` int unsigned NOT NULL COMMENT 'Ordered quantity',
  `unit_price` decimal(10,2) NOT NULL COMMENT 'Authoritative unit price locked at order creation',
  `subtotal` decimal(10,2) NOT NULL COMMENT 'Line subtotal = quantity * unit_price',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  KEY `idx_order_items_menu_item` (`menu_item_id`),
  CONSTRAINT `fk_order_items_menu` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Normalized order line items with historical price snapshots';

-- Table: order_status_history (Immutable timeline log of every order status transition)
CREATE TABLE `order_status_history` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `order_id` bigint unsigned NOT NULL COMMENT 'Parent order ID',
  `previous_status` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Status prior to transition (NULL on creation)',
  `new_status` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'New lifecycle status',
  `changed_by` bigint unsigned DEFAULT NULL COMMENT 'User who triggered the transition',
  `changed_by_role` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Role of the user at transition time',
  `note` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Optional transition note or prep time update',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Authoritative transition timestamp',
  PRIMARY KEY (`id`),
  KEY `idx_osh_order` (`order_id`,`created_at`),
  KEY `idx_osh_changed_by` (`changed_by`),
  CONSTRAINT `fk_osh_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_osh_user` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Historical log of every order status change';

-- Table: invoices (Historical financial billing snapshots linked 1:1 with orders)
CREATE TABLE `invoices` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `invoice_number` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Unique formatted invoice code (e.g., INV-2026-10001)',
  `order_id` bigint unsigned NOT NULL COMMENT 'Associated order ID (orders.id)',
  `kitchen_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Cloud kitchen name snapshot',
  `kitchen_address` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Cloud kitchen address snapshot',
  `kitchen_contact` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Cloud kitchen phone/email snapshot',
  `kitchen_gst` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Cloud kitchen tax/GST number',
  `customer_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Customer billing name snapshot',
  `customer_phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Customer phone snapshot',
  `delivery_address` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Delivery address snapshot',
  `subtotal` decimal(10,2) NOT NULL COMMENT 'Frozen historical item subtotal',
  `tax_rate` decimal(5,2) NOT NULL COMMENT 'Frozen tax percentage',
  `tax_amount` decimal(10,2) NOT NULL COMMENT 'Frozen tax amount',
  `delivery_fee` decimal(10,2) NOT NULL COMMENT 'Frozen delivery fee',
  `discount_amount` decimal(10,2) NOT NULL COMMENT 'Frozen discount amount',
  `grand_total` decimal(10,2) NOT NULL COMMENT 'Frozen grand total payable',
  `payment_status` enum('pending','paid','failed','refunded') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' COMMENT 'Payment status at invoice view/sync',
  `order_status` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Order status at invoice view/sync',
  `issued_at` datetime NOT NULL COMMENT 'Timestamp when invoice was generated',
  `generated_by` bigint unsigned DEFAULT NULL COMMENT 'User who generated the invoice',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_invoices_number` (`invoice_number`),
  UNIQUE KEY `uk_invoices_order` (`order_id`),
  KEY `idx_invoices_issued_at` (`issued_at`),
  KEY `fk_invoices_generated_by` (`generated_by`),
  CONSTRAINT `fk_invoices_generated_by` FOREIGN KEY (`generated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_invoices_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Immutable financial invoices preserving historical pricing';

-- Table: payments (Payment transaction ledger supporting COD and online gateways)
CREATE TABLE `payments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `order_id` bigint unsigned NOT NULL COMMENT 'Associated order ID (orders.id)',
  `payment_method` enum('cod','upi','card','netbanking') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Payment instrument',
  `transaction_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Gateway reference or receipt code',
  `amount` decimal(10,2) NOT NULL COMMENT 'Authoritative transaction amount',
  `status` enum('pending','paid','failed','refunded') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' COMMENT 'Payment settlement state',
  `gateway_response` text COLLATE utf8mb4_unicode_ci COMMENT 'Serialized verification payload or note',
  `paid_at` datetime DEFAULT NULL COMMENT 'Server timestamp when payment was confirmed',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  KEY `idx_payments_order` (`order_id`),
  KEY `idx_payments_status` (`status`),
  KEY `idx_payments_txn` (`transaction_id`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Order payment records and settlement status';

-- Table: audit_logs (Accountability trail for administrative and kitchen actions)
CREATE TABLE `audit_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `user_id` bigint unsigned DEFAULT NULL COMMENT 'Actor user ID (users.id)',
  `user_role` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Actor role at time of action',
  `action` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Action key (e.g., menu.price_updated, order.accepted)',
  `entity_type` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Target entity table or domain (menu_item, category, order, invoice)',
  `entity_id` bigint unsigned DEFAULT NULL COMMENT 'Target primary key ID',
  `old_value` json DEFAULT NULL COMMENT 'JSON snapshot before change',
  `new_value` json DEFAULT NULL COMMENT 'JSON snapshot after change',
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Originating IP address',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Event timestamp',
  PRIMARY KEY (`id`),
  KEY `idx_audit_user` (`user_id`),
  KEY `idx_audit_entity` (`entity_type`,`entity_id`),
  KEY `idx_audit_action` (`action`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Audit trail of administrative and kitchen operations';

SET FOREIGN_KEY_CHECKS = 1;
