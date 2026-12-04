<?php
/**
 * API Health Check Endpoint
 * URL: /cloud_kitchen/backend/health.php (or /api/../health.php)
 */

require_once __DIR__ . '/helpers/response.php';

handle_preflight();

json_success([
    'php_version' => PHP_VERSION,
    'app_env' => env_val('APP_ENV', 'development'),
    'timestamp' => date('c'),
], "Shoba's Home Food API is running");
