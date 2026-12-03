-- ============================================================================
-- Table: order_items
-- Purpose: Normalized order line items preserving historical unit_price snapshots
-- ============================================================================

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
