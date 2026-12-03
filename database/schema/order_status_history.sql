-- ============================================================================
-- Table: order_status_history
-- Purpose: Immutable timeline log of every order status transition
-- ============================================================================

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
