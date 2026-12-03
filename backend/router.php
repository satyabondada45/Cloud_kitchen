<?php
/**
 * PHP Built-in Server Router (for local development: php -S 127.0.0.1:8000 backend/router.php)
 * Routes /api/* to backend/api/* and serves static assets from /uploads/* safely.
 */

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$rootDir = realpath(__DIR__ . '/..') ?: dirname(__DIR__);

// Serve uploaded menu/invoice assets safely
if (str_starts_with($uriPath, '/uploads/')) {
    $relative = ltrim($uriPath, '/');
    $fullPath = realpath($rootDir . '/' . $relative);
    $uploadsRoot = realpath($rootDir . '/uploads');

    if ($fullPath && $uploadsRoot && str_starts_with($fullPath, $uploadsRoot) && is_file($fullPath)) {
        $ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
        $mimeMap = [
            'jpg' => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            'svg' => 'image/svg+xml',
            'pdf' => 'application/pdf',
        ];
        if (isset($mimeMap[$ext])) {
            header('Content-Type: ' . $mimeMap[$ext]);
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: public, max-age=3600');
            readfile($fullPath);
            return true;
        }
    }
    http_response_code(404);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'Asset not found']);
    return true;
}

// Route /api/* directly to backend/api/*
if (str_starts_with($uriPath, '/api/')) {
    $apiFile = realpath(__DIR__ . $uriPath);
    $apiRoot = realpath(__DIR__ . '/api');

    if ($apiFile && $apiRoot && str_starts_with($apiFile, $apiRoot) && is_file($apiFile) && pathinfo($apiFile, PATHINFO_EXTENSION) === 'php') {
        require $apiFile;
        return true;
    }

    http_response_code(404);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'API endpoint not found']);
    return true;
}

http_response_code(200);
header('Content-Type: application/json');
echo json_encode([
    'success' => true,
    'message' => 'Cloud Kitchen PHP API Server is running',
    'data' => ['timestamp' => date('c')],
]);
return true;
