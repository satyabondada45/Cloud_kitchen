-- ============================================================================
-- Table: audit_logs
-- Purpose: Accountability trail for administrative and kitchen actions
-- ============================================================================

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
