<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
$user = require_roles(['restaurant'], $pdo);

$restaurantId = (int) ($user['restaurant_id'] ?? 0);
if ($restaurantId <= 0) {
    json_error('No cloud kitchen profile is linked to this account.', 403);
}

$profileStmt = $pdo->prepare('SELECT * FROM restaurant_profiles WHERE id = :rid LIMIT 1');
$profileStmt->execute([':rid' => $restaurantId]);
$profile = $profileStmt->fetch();

$countsStmt = $pdo->prepare(
    "SELECT
        SUM(CASE WHEN status = 'order_placed' THEN 1 ELSE 0 END) AS new_orders,
        SUM(CASE WHEN status = 'order_received' THEN 1 ELSE 0 END) AS received_orders,
        SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted_orders,
        SUM(CASE WHEN status = 'started_preparing' THEN 1 ELSE 0 END) AS preparing_orders,
        SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready_orders,
        SUM(CASE WHEN status = 'out_for_delivery' THEN 1 ELSE 0 END) AS out_for_delivery_orders,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered_orders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,
        SUM(CASE WHEN order_date = CURDATE() THEN 1 ELSE 0 END) AS today_orders,
        COALESCE(SUM(CASE WHEN order_date = CURDATE() AND status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS today_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' AND payment_status = 'paid' THEN grand_total ELSE 0 END), 0) AS settled_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' AND payment_status = 'pending' THEN grand_total ELSE 0 END), 0) AS pending_collection
     FROM orders
     WHERE restaurant_id = :rid"
);
$countsStmt->execute([':rid' => $restaurantId]);
$stats = $countsStmt->fetch() ?: [];

foreach ($stats as $k => $v) {
    $stats[$k] = str_contains($k, 'revenue') || $k === 'pending_collection' ? (float) $v : (int) $v;
}

json_success([
    'restaurant' => [
        'id' => (int) $profile['id'],
        'kitchen_name' => $profile['kitchen_name'],
        'tagline' => $profile['tagline'],
        'address' => trim(implode(', ', array_filter([$profile['address_line1'], $profile['address_line2'], $profile['city']]))),
        'contact_phone' => $profile['contact_phone'],
        'opening_time' => $profile['opening_time'],
        'closing_time' => $profile['closing_time'],
        'is_accepting_orders' => (bool) $profile['is_accepting_orders'],
    ],
    'stats' => $stats,
    'server_time' => date('Y-m-d H:i:s'),
], 'Restaurant dashboard loaded');
