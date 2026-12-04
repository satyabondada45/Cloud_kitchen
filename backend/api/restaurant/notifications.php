<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';
require_once __DIR__ . '/../../helpers/order_helpers.php';
require_once __DIR__ . '/../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
$user = require_roles(['restaurant'], $pdo);

$restaurantId = (int) ($user['restaurant_id'] ?? 0);
if ($restaurantId <= 0) {
    json_error('No cloud kitchen profile is linked to this account.', 403);
}

// Always read latest committed order ID assigned strictly to this restaurant
$maxStmt = $pdo->prepare('SELECT COALESCE(MAX(id), 0) AS latest_order_id FROM orders WHERE restaurant_id = :rid');
$maxStmt->execute([':rid' => $restaurantId]);
$latestOrderId = (int) $maxStmt->fetchColumn();

// Advance safe cursor only behind a 30s window so out-of-order concurrent commits are never skipped
$safeStmt = $pdo->prepare(
    'SELECT COALESCE(MAX(id), 0) AS safe_cursor_id
     FROM orders
     WHERE restaurant_id = :rid AND created_at < DATE_SUB(NOW(), INTERVAL 30 SECOND)'
);
$safeStmt->execute([':rid' => $restaurantId]);
$safeCursorId = (int) $safeStmt->fetchColumn();

$sinceIdParam = $_GET['since_id'] ?? null;

// Initial load without since_id establishes baseline only (never emits historical orders)
if ($sinceIdParam === null || $sinceIdParam === '') {
    json_success([
        'baseline_order_id' => $latestOrderId,
        'latest_order_id' => $latestOrderId,
        'safe_cursor_id' => $latestOrderId,
        'notifications' => [],
        'server_time' => date('Y-m-d H:i:s'),
    ], 'Notification baseline initialized');
}

$sinceId = max(0, (int) $sinceIdParam);

// Fetch only committed, non-cancelled orders assigned to this restaurant created after baseline/cursor
$ordersStmt = $pdo->prepare(
    "SELECT o.id, o.order_number, o.customer_name, o.customer_phone, o.delivery_address,
            o.grand_total, o.payment_method, o.payment_status, o.status,
            o.order_date, o.order_time, o.created_at
     FROM orders o
     WHERE o.restaurant_id = :rid
       AND o.id > :since_id
       AND o.status != 'cancelled'
     ORDER BY o.id ASC
     LIMIT 30"
);
$ordersStmt->bindValue(':rid', $restaurantId, PDO::PARAM_INT);
$ordersStmt->bindValue(':since_id', $sinceId, PDO::PARAM_INT);
$ordersStmt->execute();
$orders = $ordersStmt->fetchAll();

if ($orders !== []) {
    $ids = array_map(static fn($r) => (int) $r['id'], $orders);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $itemsStmt = $pdo->prepare(
        "SELECT id, order_id, item_name, quantity, unit_price, subtotal
         FROM order_items
         WHERE order_id IN ({$placeholders})
         ORDER BY id ASC"
    );
    $itemsStmt->execute($ids);
    $itemsByOrder = [];
    foreach ($itemsStmt->fetchAll() as $it) {
        $oid = (int) $it['order_id'];
        $itemsByOrder[$oid][] = [
            'id' => (int) $it['id'],
            'item_name' => $it['item_name'],
            'quantity' => (int) $it['quantity'],
            'unit_price' => (float) $it['unit_price'],
            'subtotal' => (float) $it['subtotal'],
        ];
    }

    foreach ($orders as &$ord) {
        $oid = (int) $ord['id'];
        $ord['id'] = $oid;
        $ord['grand_total'] = (float) $ord['grand_total'];
        $ord['status_label'] = ORDER_STATUS_LABELS[$ord['status']] ?? $ord['status'];
        $ord['items'] = $itemsByOrder[$oid] ?? [];
    }
    unset($ord);
}

json_success([
    'latest_order_id' => $latestOrderId,
    'safe_cursor_id' => max($sinceId, $safeCursorId),
    'notifications' => $orders,
    'server_time' => date('Y-m-d H:i:s'),
], 'Restaurant notifications checked');
