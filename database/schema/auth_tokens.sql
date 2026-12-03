-- ============================================================================
-- Table: auth_tokens
-- Purpose: Tracks active/revoked JWT token IDs and CSRF tokens per session
-- ============================================================================

CREATE TABLE `auth_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `user_id` bigint unsigned NOT NULL COMMENT 'Owner user ID',
  `token_id` char(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Unique JWT jti identifier (SHA-256 hex)',
  `csrf_token` char(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Associated CSRF protection token',
  `user_agent` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Client user agent string',
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Client IP address at login',
  `expires_at` datetime NOT NULL COMMENT 'Token expiration timestamp',
  `revoked_at` datetime DEFAULT NULL COMMENT 'Set when user logs out or session is invalidated',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Token issuance timestamp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_auth_tokens_jti` (`token_id`),
  KEY `idx_auth_tokens_user_id` (`user_id`),
  KEY `idx_auth_tokens_expires` (`expires_at`),
  CONSTRAINT `fk_auth_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Server-side session/JWT revocation store';
