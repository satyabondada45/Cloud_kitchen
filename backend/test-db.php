<?php
/**
 * Development-Only Database Verification Endpoint
 * URL: http://localhost/cloud_kitchen/backend/test-db.php
 * IMPORTANT: Automatically disabled when APP_ENV=production.
 */

require_once __DIR__ . '/config/env.php';
require_once __DIR__ . '/helpers/response.php';

handle_preflight();

if (env_val('APP_ENV', 'development') === 'production') {
    json_error('This diagnostic endpoint is disabled in production.', 403);
}

require_once __DIR__ . '/config/database.php';

try {
    $db = Database::getConnection();
    $dbName = (string) $db->query('SELECT DATABASE()')->fetchColumn();
    $host = env_val('DB_HOST', '127.0.0.1');
    $port = (int) env_val('DB_PORT', '3306');
    $user = env_val('DB_USER', 'root');

    send_security_headers();
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => 'Database connected successfully.',
        'database' => $dbName,
        'host' => $host,
        'port' => $port,
        'user' => $user,
        'data' => [
            'database' => $dbName,
            'host' => $host,
            'port' => $port,
            'user' => $user,
            'php_version' => PHP_VERSION,
            'pdo_mysql_enabled' => extension_loaded('pdo_mysql'),
        ],
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
} catch (Throwable $e) {
    error_log(date('Y-m-d H:i:s') . ' test-db.php DB ERROR: ' . $e->getMessage());
    json_error($e->getMessage(), 500);
}
