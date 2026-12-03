<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
$user = authenticate_request($pdo, true);

json_success([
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
    'csrf_token' => $user['csrf_token'],
], 'Session active');
