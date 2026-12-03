<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
require_roles(['admin'], $pdo);

$stmt = $pdo->query(
    'SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.last_login_at, u.created_at,
            rp.id AS restaurant_id, rp.kitchen_name, rp.city, rp.is_accepting_orders,
            (SELECT COUNT(*) FROM orders o WHERE o.customer_id = u.id) AS customer_orders_count,
            (SELECT COUNT(*) FROM orders o WHERE o.restaurant_id = rp.id) AS restaurant_orders_count
     FROM users u
     LEFT JOIN restaurant_profiles rp ON rp.user_id = u.id
     ORDER BY FIELD(u.role, "admin", "restaurant", "customer"), u.created_at DESC'
);

$users = array_map(static function (array $row): array {
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'email' => $row['email'],
        'phone' => $row['phone'],
        'role' => $row['role'],
        'status' => $row['status'],
        'last_login_at' => $row['last_login_at'],
        'created_at' => $row['created_at'],
        'restaurant_id' => $row['restaurant_id'] !== null ? (int) $row['restaurant_id'] : null,
        'kitchen_name' => $row['kitchen_name'],
        'city' => $row['city'],
        'is_accepting_orders' => $row['is_accepting_orders'] !== null ? (bool) $row['is_accepting_orders'] : null,
        'orders_count' => $row['role'] === 'restaurant' ? (int) $row['restaurant_orders_count'] : (int) $row['customer_orders_count'],
    ];
}, $stmt->fetchAll());

json_success(['users' => $users], 'Users loaded');
