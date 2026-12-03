-- ============================================================================
-- Table: invoices
-- Purpose: Historical financial billing snapshots linked 1:1 with orders
-- ============================================================================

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
