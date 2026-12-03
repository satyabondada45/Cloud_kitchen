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

$statusFilter = clean_text($_GET['status'] ?? 'all', 40);
$restaurantId = isset($_GET['restaurant_id']) && ctype_digit((string) $_GET['restaurant_id']) ? (int) $_GET['restaurant_id'] : 0;
$from = clean_text($_GET['from'] ?? '', 20);
$to = clean_text($_GET['to'] ?? '', 20);
$search = clean_text($_GET['search'] ?? '', 100);
$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(50, max(1, (int) ($_GET['limit'] ?? 15)));
$offset = ($page - 1) * $limit;

$where = [];
$params = [];

if ($statusFilter === 'pending') {
    $where[] = "o.status IN ('order_placed', 'order_received', 'accepted', 'started_preparing', 'ready', 'out_for_delivery')";
} elseif (array_key_exists($statusFilter, ORDER_STATUS_LABELS)) {
    $where[] = 'o.status = :status';
    $params[':status'] = $statusFilter;
}

if ($restaurantId > 0) {
    $where[] = 'o.restaurant_id = :rid';
    $params[':rid'] = $restaurantId;
}
if ($from !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
    $where[] = 'o.order_date >= :from_date';
    $params[':from_date'] = $from;
}
if ($to !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
    $where[] = 'o.order_date <= :to_date';
    $params[':to_date'] = $to;
}
if ($search !== '') {
    $where[] = '(o.order_number LIKE :q1 OR o.customer_name LIKE :q2 OR o.customer_phone LIKE :q3 OR rp.kitchen_name LIKE :q4)';
    $like = '%' . $search . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
    $params[':q3'] = $like;
    $params[':q4'] = $like;
}

$whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

$countStmt = $pdo->prepare(
    "SELECT COUNT(*) FROM orders o INNER JOIN restaurant_profiles rp ON rp.id = o.restaurant_id {$whereSql}"
);
$countStmt->execute($params);
$total = (int) $countStmt->fetchColumn();

$sql = "SELECT o.*, rp.kitchen_name, u.email AS customer_email, inv.invoice_number
        FROM orders o
        INNER JOIN restaurant_profiles rp ON rp.id = o.restaurant_id
        INNER JOIN users u ON u.id = o.customer_id
        LEFT JOIN invoices inv ON inv.order_id = o.id
        {$whereSql}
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
    $itemsStmt = $pdo->prepare("SELECT * FROM order_items WHERE order_id IN ({$placeholders}) ORDER BY id ASC");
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
], 'All orders loaded');
