-- ============================================================================
-- Table: customer_addresses
-- Purpose: Saved delivery addresses belonging to authenticated customers
-- ============================================================================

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
