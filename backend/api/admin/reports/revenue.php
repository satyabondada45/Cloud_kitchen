<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/security.php';
require_once __DIR__ . '/../../../helpers/order_helpers.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
require_roles(['admin'], $pdo);

$from = clean_text($_GET['from'] ?? date('Y-m-01'), 20);
$to = clean_text($_GET['to'] ?? date('Y-m-d'), 20);

if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
    $from = date('Y-m-01');
}
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
    $to = date('Y-m-d');
}
if ($from > $to) {
    [$from, $to] = [$to, $from];
}

// 1. Fixed window revenue metrics
$windows = $pdo->query(
    "SELECT
        COALESCE(SUM(CASE WHEN order_date = CURDATE() AND status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS today_revenue,
        COALESCE(SUM(CASE WHEN order_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS weekly_revenue,
        COALESCE(SUM(CASE WHEN YEAR(order_date) = YEAR(CURDATE()) AND MONTH(order_date) = MONTH(CURDATE()) AND status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS monthly_revenue,
        COALESCE(SUM(CASE WHEN YEAR(order_date) = YEAR(CURDATE()) AND status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS yearly_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS total_revenue
     FROM orders"
)->fetch();

// 2. Date-filtered period summary
$periodStmt = $pdo->prepare(
    "SELECT
        COUNT(*) AS total_orders,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS completed_orders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS revenue,
        COALESCE(AVG(CASE WHEN status != 'cancelled' THEN grand_total ELSE NULL END), 0) AS avg_order_value
     FROM orders
     WHERE order_date BETWEEN :from_d AND :to_d"
);
$periodStmt->execute([':from_d' => $from, ':to_d' => $to]);
$periodSummary = $periodStmt->fetch();

// 3. Revenue by day within filtered range
$byDayStmt = $pdo->prepare(
    "SELECT order_date AS label,
            COUNT(*) AS order_count,
            COALESCE(SUM(CASE WHEN status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS revenue
     FROM orders
     WHERE order_date BETWEEN :from_d AND :to_d
     GROUP BY order_date
     ORDER BY order_date ASC"
);
$byDayStmt->execute([':from_d' => $from, ':to_d' => $to]);
$revenueByDay = array_map(static fn($r) => [
    'label' => $r['label'],
    'order_count' => (int) $r['order_count'],
    'revenue' => (float) $r['revenue'],
], $byDayStmt->fetchAll());

// 4. Revenue by month (last 12 months)
$byMonthStmt = $pdo->query(
    "SELECT DATE_FORMAT(order_date, '%Y-%m') AS month_key,
            DATE_FORMAT(order_date, '%b %Y') AS label,
            COUNT(*) AS order_count,
            COALESCE(SUM(CASE WHEN status != 'cancelled' THEN grand_total ELSE 0 END), 0) AS revenue
     FROM orders
     WHERE order_date >= DATE_SUB(CURDATE(), INTERVAL 11 MONTH)
     GROUP BY month_key, label
     ORDER BY month_key ASC"
);
$revenueByMonth = array_map(static fn($r) => [
    'month_key' => $r['month_key'],
    'label' => $r['label'],
    'order_count' => (int) $r['order_count'],
    'revenue' => (float) $r['revenue'],
], $byMonthStmt->fetchAll());

// 5. Orders by status within filtered range
$byStatusStmt = $pdo->prepare(
    "SELECT status, COUNT(*) AS count, COALESCE(SUM(grand_total), 0) AS amount
     FROM orders
     WHERE order_date BETWEEN :from_d AND :to_d
     GROUP BY status"
);
$byStatusStmt->execute([':from_d' => $from, ':to_d' => $to]);
$ordersByStatus = array_map(static fn($r) => [
    'status' => $r['status'],
    'label' => ORDER_STATUS_LABELS[$r['status']] ?? $r['status'],
    'count' => (int) $r['count'],
    'amount' => (float) $r['amount'],
], $byStatusStmt->fetchAll());

// 6. Most ordered items within filtered range
$topItemsStmt = $pdo->prepare(
    "SELECT oi.menu_item_id,
            COALESCE(mi.name, oi.item_name) AS item_name,
            SUM(oi.quantity) AS total_qty,
            COALESCE(SUM(oi.subtotal), 0) AS total_revenue
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id
     WHERE o.order_date BETWEEN :from_d AND :to_d AND o.status != 'cancelled'
     GROUP BY oi.menu_item_id, item_name
     ORDER BY total_qty DESC, total_revenue DESC
     LIMIT 8"
);
$topItemsStmt->execute([':from_d' => $from, ':to_d' => $to]);
$mostOrderedItems = array_map(static fn($r) => [
    'menu_item_id' => (int) $r['menu_item_id'],
    'item_name' => $r['item_name'],
    'total_qty' => (int) $r['total_qty'],
    'total_revenue' => (float) $r['total_revenue'],
], $topItemsStmt->fetchAll());

// 7. Category performance within filtered range
$catPerfStmt = $pdo->prepare(
    "SELECT c.id AS category_id, c.name AS category_name,
            COALESCE(SUM(oi.quantity), 0) AS units_sold,
            COALESCE(SUM(oi.subtotal), 0) AS revenue
     FROM categories c
     LEFT JOIN menu_items mi ON mi.category_id = c.id
     LEFT JOIN order_items oi ON oi.menu_item_id = mi.id
     LEFT JOIN orders o ON o.id = oi.order_id AND o.order_date BETWEEN :from_d AND :to_d AND o.status != 'cancelled'
     WHERE c.is_active = 1
     GROUP BY c.id, c.name
     HAVING units_sold > 0 OR c.is_active = 1
     ORDER BY revenue DESC, units_sold DESC"
);
$catPerfStmt->execute([':from_d' => $from, ':to_d' => $to]);
$categoryPerformance = array_map(static fn($r) => [
    'category_id' => (int) $r['category_id'],
    'category_name' => $r['category_name'],
    'units_sold' => (int) $r['units_sold'],
    'revenue' => (float) $r['revenue'],
], $catPerfStmt->fetchAll());

json_success([
    'filters' => ['from' => $from, 'to' => $to],
    'summary' => [
        'today_revenue' => (float) $windows['today_revenue'],
        'weekly_revenue' => (float) $windows['weekly_revenue'],
        'monthly_revenue' => (float) $windows['monthly_revenue'],
        'yearly_revenue' => (float) $windows['yearly_revenue'],
        'total_revenue' => (float) $windows['total_revenue'],
    ],
    'period' => [
        'total_orders' => (int) ($periodSummary['total_orders'] ?? 0),
        'completed_orders' => (int) ($periodSummary['completed_orders'] ?? 0),
        'cancelled_orders' => (int) ($periodSummary['cancelled_orders'] ?? 0),
        'revenue' => (float) ($periodSummary['revenue'] ?? 0),
        'avg_order_value' => round((float) ($periodSummary['avg_order_value'] ?? 0), 2),
    ],
    'charts' => [
        'revenue_by_day' => $revenueByDay,
        'revenue_by_month' => $revenueByMonth,
        'orders_by_status' => $ordersByStatus,
        'most_ordered_items' => $mostOrderedItems,
        'category_performance' => $categoryPerformance,
    ],
], 'Revenue analytics loaded');
