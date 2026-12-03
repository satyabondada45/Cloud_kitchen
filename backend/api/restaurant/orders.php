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

$statusFilter = clean_text($_GET['status'] ?? 'all', 40);
$search = clean_text($_GET['search'] ?? '', 80);
$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(50, max(1, (int) ($_GET['limit'] ?? 20)));
$offset = ($page - 1) * $limit;

$where = ['o.restaurant_id = :rid'];
$params = [':rid' => $restaurantId];

if ($statusFilter === 'active') {
    $where[] = "o.status NOT IN ('delivered', 'cancelled')";
} elseif ($statusFilter === 'new') {
    $where[] = "o.status IN ('order_placed', 'order_received')";
} elseif (array_key_exists($statusFilter, ORDER_STATUS_LABELS)) {
    $where[] = 'o.status = :status';
    $params[':status'] = $statusFilter;
}

if ($search !== '') {
    $where[] = '(o.order_number LIKE :q_num OR o.customer_name LIKE :q_name OR o.customer_phone LIKE :q_phone)';
    $like = '%' . $search . '%';
    $params[':q_num'] = $like;
    $params[':q_name'] = $like;
    $params[':q_phone'] = $like;
}

$whereSql = implode(' AND ', $where);

$countStmt = $pdo->prepare("SELECT COUNT(*) FROM orders o WHERE {$whereSql}");
$countStmt->execute($params);
$total = (int) $countStmt->fetchColumn();

$sql = "SELECT o.*, inv.invoice_number
        FROM orders o
        LEFT JOIN invoices inv ON inv.order_id = o.id
        WHERE {$whereSql}
        ORDER BY FIELD(o.status, 'order_placed', 'order_received', 'accepted', 'started_preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'),
                 o.created_at DESC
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
        "SELECT oi.*, mi.image_path AS current_menu_image
         FROM order_items oi
         LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id
         WHERE oi.order_id IN ({$placeholders})
         ORDER BY oi.id ASC"
    );
    $itemsStmt->execute($ids);
    $itemsByOrder = [];
    foreach ($itemsStmt->fetchAll() as $it) {
        $oid = (int) $it['order_id'];
        $it['id'] = (int) $it['id'];
        $it['quantity'] = (int) $it['quantity'];
        $it['unit_price'] = (float) $it['unit_price'];
        $it['subtotal'] = (float) $it['subtotal'];
        $it['display_image'] = $it['current_menu_image'] ?: $it['item_image'];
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
    'server_time' => date('Y-m-d H:i:s'),
], 'Restaurant orders loaded');
