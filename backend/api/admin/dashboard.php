<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/order_helpers.php';
require_once __DIR__ . '/../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
require_roles(['admin'], $pdo);

$totalCustomers = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'customer'")->fetchColumn();
$totalRestaurants = (int) $pdo->query('SELECT COUNT(*) FROM restaurant_profiles')->fetchColumn();
$totalMenuItems = (int) $pdo->query('SELECT COUNT(*) FROM menu_items WHERE is_active = 1')->fetchColumn();

$orderStats = $pdo->query(
    "SELECT
        COUNT(*) AS total_orders,
        SUM(CASE WHEN order_date = CURDATE() THEN 1 ELSE 0 END) AS today_orders,
        SUM(CASE WHEN status IN ('order_placed', 'order_received', 'accepted', 'started_preparing', 'ready', 'out_for_delivery') THEN 1 ELSE 0 END) AS pending_orders,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS completed_orders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,
        COALESCE(SUM(CASE WHEN order_date = CURDATE() AND status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS today_revenue,
        COALESCE(SUM(CASE WHEN YEAR(order_date) = YEAR(CURDATE()) AND MONTH(order_date) = MONTH(CURDATE()) AND status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS monthly_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS total_revenue
     FROM orders"
)->fetch();

$recentOrdersStmt = $pdo->query(
    'SELECT o.id, o.order_number, o.customer_name, o.grand_total, o.status, o.payment_status,
            o.order_date, o.order_time, o.created_at, rp.kitchen_name
     FROM orders o
     INNER JOIN restaurant_profiles rp ON rp.id = o.restaurant_id
     ORDER BY o.created_at DESC
     LIMIT 6'
);
$recentOrders = $recentOrdersStmt->fetchAll();
foreach ($recentOrders as &$ro) {
    $ro['id'] = (int) $ro['id'];
    $ro['grand_total'] = (float) $ro['grand_total'];
    $ro['status_label'] = ORDER_STATUS_LABELS[$ro['status']] ?? $ro['status'];
}
unset($ro);

$auditStmt = $pdo->query(
    'SELECT al.id, al.action, al.entity_type, al.entity_id, al.user_role, al.created_at, u.name AS actor_name
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.user_id
     ORDER BY al.created_at DESC
     LIMIT 8'
);
$recentAudits = $auditStmt->fetchAll();

json_success([
    'stats' => [
        'total_customers' => $totalCustomers,
        'total_restaurants' => $totalRestaurants,
        'total_menu_items' => $totalMenuItems,
        'total_orders' => (int) ($orderStats['total_orders'] ?? 0),
        'today_orders' => (int) ($orderStats['today_orders'] ?? 0),
        'pending_orders' => (int) ($orderStats['pending_orders'] ?? 0),
        'completed_orders' => (int) ($orderStats['completed_orders'] ?? 0),
        'cancelled_orders' => (int) ($orderStats['cancelled_orders'] ?? 0),
        'today_revenue' => (float) ($orderStats['today_revenue'] ?? 0),
        'monthly_revenue' => (float) ($orderStats['monthly_revenue'] ?? 0),
        'total_revenue' => (float) ($orderStats['total_revenue'] ?? 0),
    ],
    'recent_orders' => $recentOrders,
    'recent_audits' => $recentAudits,
], 'Admin dashboard statistics loaded');
