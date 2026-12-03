-- ============================================================================
-- Table: categories
-- Purpose: Dynamic menu categories managed by Admin
-- ============================================================================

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
