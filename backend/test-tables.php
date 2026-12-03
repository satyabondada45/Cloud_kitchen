<?php
/**
 * Development-Only Table Inspection Endpoint
 * URL: http://localhost/cloud_kitchen/backend/test-tables.php
 * Confirms connection to cloud_kitchen and lists existing tables without modifying anything.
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
    $tables = $db->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);

    send_security_headers();
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => 'Existing tables retrieved.',
        'database' => $dbName,
        'tables' => $tables,
        'data' => [
            'database' => $dbName,
            'tables' => $tables,
        ],
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
} catch (Throwable $e) {
    error_log('test-tables.php failure: ' . $e->getMessage());
    json_error('Unable to inspect tables.', 500);
}
