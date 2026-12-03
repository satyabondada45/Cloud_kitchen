<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';
require_once __DIR__ . '/../../helpers/order_helpers.php';
require_once __DIR__ . '/../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
$user = require_roles(['customer'], $pdo);

$filter = clean_text($_GET['filter'] ?? 'all', 30);
$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(50, max(1, (int) ($_GET['limit'] ?? 10)));
$offset = ($page - 1) * $limit;

$where = ['o.customer_id = :cid'];
$params = [':cid' => $user['id']];

if ($filter === 'current') {
    $where[] = "o.status NOT IN ('delivered', 'cancelled')";
} elseif ($filter === 'completed') {
    $where[] = "o.status = 'delivered'";
} elseif ($filter === 'cancelled') {
    $where[] = "o.status = 'cancelled'";
} elseif (array_key_exists($filter, ORDER_STATUS_LABELS)) {
    $where[] = 'o.status = :status';
    $params[':status'] = $filter;
}

$whereSql = implode(' AND ', $where);

$countStmt = $pdo->prepare("SELECT COUNT(*) FROM orders o WHERE {$whereSql}");
$countStmt->execute($params);
$total = (int) $countStmt->fetchColumn();

$sql = "SELECT o.*, rp.kitchen_name,
               inv.invoice_number
        FROM orders o
        INNER JOIN restaurant_profiles rp ON rp.id = o.restaurant_id
        LEFT JOIN invoices inv ON inv.order_id = o.id
        WHERE {$whereSql}
        ORDER BY o.created_at DESC, o.id DESC
        LIMIT :lim OFFSET :off";

$stmt = $pdo->prepare($sql);
foreach ($params as $k => $v) {
    $stmt->bindValue($k, $v);
}
$stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
$stmt->bindValue(':off', $offset, PDO::PARAM_INT);
$stmt->execute();
$orders = $stmt->fetchAll();

if ($orders !== []) {
    $ids = array_map(static fn($r) => (int) $r['id'], $orders);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $itemsStmt = $pdo->prepare(
        "SELECT oi.* FROM order_items oi WHERE oi.order_id IN ({$placeholders}) ORDER BY oi.id ASC"
    );
    $itemsStmt->execute($ids);
    $itemsByOrder = [];
    foreach ($itemsStmt->fetchAll() as $it) {
        $oid = (int) $it['order_id'];
        $it['id'] = (int) $it['id'];
        $it['quantity'] = (int) $it['quantity'];
        $it['unit_price'] = (float) $it['unit_price'];
        $it['subtotal'] = (float) $it['subtotal'];
        $itemsByOrder[$oid][] = $it;
    }

    foreach ($orders as &$ord) {
        $oid = (int) $ord['id'];
        $ord['id'] = $oid;
        $ord['subtotal'] = (float) $ord['subtotal'];
        $ord['tax_amount'] = (float) $ord['tax_amount'];
        $ord['delivery_fee'] = (float) $ord['delivery_fee'];
        $ord['discount_amount'] = (float) $ord['discount_amount'];
        $ord['grand_total'] = (float) $ord['grand_total'];
        $ord['estimated_prep_minutes'] = $ord['estimated_prep_minutes'] !== null ? (int) $ord['estimated_prep_minutes'] : null;
        $ord['status_label'] = ORDER_STATUS_LABELS[$ord['status']] ?? $ord['status'];
        $ord['items'] = $itemsByOrder[$oid] ?? [];
    }
    unset($ord);
}

json_success([
    'orders' => $orders,
    'pagination' => [
        'page' => $page,
        'limit' => $limit,
        'total' => $total,
        'total_pages' => (int) ceil($total / $limit),
    ],
], 'Customer orders loaded');
