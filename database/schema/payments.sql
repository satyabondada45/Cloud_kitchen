-- ============================================================================
-- Table: payments
-- Purpose: Payment transaction ledger supporting COD and online gateways
-- ============================================================================

CREATE TABLE `payments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `order_id` bigint unsigned NOT NULL COMMENT 'Associated order ID (orders.id)',
  `payment_method` enum('cod','upi','card','netbanking') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Payment instrument',
  `transaction_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Gateway reference or receipt code',
  `amount` decimal(10,2) NOT NULL COMMENT 'Authoritative transaction amount',
  `status` enum('pending','paid','failed','refunded') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' COMMENT 'Payment settlement state',
  `gateway_response` text COLLATE utf8mb4_unicode_ci COMMENT 'Serialized verification payload or note',
  `paid_at` datetime DEFAULT NULL COMMENT 'Server timestamp when payment was confirmed',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  KEY `idx_payments_order` (`order_id`),
  KEY `idx_payments_status` (`status`),
  KEY `idx_payments_txn` (`transaction_id`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Order payment records and settlement status';
