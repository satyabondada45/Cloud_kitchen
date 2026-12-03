-- ============================================================================
-- Table: users
-- Purpose: Centralized user authentication and account table for all RBAC roles
-- ============================================================================

CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key for user',
  `role_id` tinyint unsigned NOT NULL COMMENT 'Foreign key to roles.id',
  `role` enum('admin','restaurant','customer') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Denormalized indexed role slug for fast RBAC checks',
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Full name of the user',
  `email` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Unique login email address',
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Contact phone number',
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Bcrypt/Argon2 password hash created via password_hash()',
  `status` enum('active','inactive','suspended') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active' COMMENT 'Account lifecycle status',
  `reset_token_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Hashed password reset token for recovery flow',
  `reset_token_expires_at` datetime DEFAULT NULL COMMENT 'Expiry timestamp for password reset token',
  `last_login_at` datetime DEFAULT NULL COMMENT 'Timestamp of most recent successful login',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Account registration timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Account update timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_status` (`status`),
  KEY `idx_users_phone` (`phone`),
  KEY `idx_users_role_id` (`role_id`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Centralized user accounts for all RBAC roles';
