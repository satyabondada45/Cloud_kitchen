<?php

header('Content-Type: application/json');

require_once __DIR__ . '/database.php';

try {

    $stmt = $pdo->query("SHOW TABLES");

    $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);

    echo json_encode([
        'success' => true,
        'database' => 'cloud_kitchen',
        'tables' => $tables
    ], JSON_PRETTY_PRINT);

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}