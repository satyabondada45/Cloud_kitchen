<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
$isPassive = isset($_GET['passive']) && $_GET['passive'] === '1';
$user = authenticate_request($pdo, !$isPassive);

if (!$user) {
    json_success([
        'authenticated' => false,
        'user' => null,
    ], 'No active session');
}

json_success([
    'authenticated' => true,
    'user' => [
        'id' => $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'role' => $user['role'],
        'status' => $user['status'],
        'restaurant_id' => $user['restaurant_id'],
        'kitchen_name' => $user['kitchen_name'],
    ],
    'token' => $user['token'],
    'csrf_token' => $user['csrf_token'],
], 'Session active');
