-- ============================================================================
-- Table: menu_items
-- Purpose: Single centralized source of truth for dishes across Admin, Restaurant, Customer
-- ============================================================================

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
