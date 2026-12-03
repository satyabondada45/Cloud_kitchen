-- ============================================================================
-- Table: restaurant_profiles
-- Purpose: Cloud kitchen branch profiles linked to restaurant accounts
-- ============================================================================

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
