-- ============================================================================
-- Table: cart_items
-- Purpose: Server-side persistent cart for authenticated customers
-- ============================================================================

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
