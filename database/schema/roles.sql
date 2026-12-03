-- ============================================================================
-- Table: roles
-- Purpose: Defines canonical RBAC roles (admin, restaurant, customer)
-- ============================================================================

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
