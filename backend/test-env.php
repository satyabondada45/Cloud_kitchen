<?php
/**
 * Step 9 Diagnostic: Verifies PHP, PDO, pdo_mysql, and .env loading safely
 * without ever exposing DB_PASSWORD.
 */

require_once __DIR__ . '/config/env.php';
require_once __DIR__ . '/helpers/response.php';

handle_preflight();

if (env_val('APP_ENV', 'development') === 'production') {
    json_error('Diagnostic disabled in production.', 403);
}

$envPath = CK_BACKEND_DIR . DIRECTORY_SEPARATOR . '.env';
$dbPass = env_val('DB_PASSWORD', env_val('DB_PASS', ''));

json_success([
    'php_version' => PHP_VERSION,
    'pdo_available' => extension_loaded('pdo'),
    'pdo_mysql_available' => extension_loaded('pdo_mysql'),
    'env_path' => $envPath,
    'env_found' => is_file($envPath),
    'DB_HOST' => env_val('DB_HOST', '(unset)'),
    'DB_PORT' => env_val('DB_PORT', '(unset)'),
    'DB_NAME' => env_val('DB_NAME', '(unset)'),
    'DB_USER' => env_val('DB_USER', '(unset)'),
    'DB_PASSWORD' => $dbPass !== '' ? 'configured' : 'empty',
], 'Environment diagnostic');
