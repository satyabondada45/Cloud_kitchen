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
$promo = clean_text($_GET['promo'] ?? '', 40);

$stmt = $pdo->prepare(
    'SELECT ci.id AS cart_item_id, ci.quantity,
            mi.id AS menu_item_id, mi.name, mi.slug, mi.price, mi.image_path,
            mi.dietary_type, mi.prep_time_minutes, mi.is_available, mi.is_active,
            c.name AS category_name, c.is_active AS category_active
     FROM cart_items ci
     INNER JOIN menu_items mi ON mi.id = ci.menu_item_id
     INNER JOIN categories c ON c.id = mi.category_id
     WHERE ci.user_id = :user_id
     ORDER BY ci.created_at ASC'
);
$stmt->execute([':user_id' => $user['id']]);
$rows = $stmt->fetchAll();

$items = [];
$subtotal = 0.00;
$hasUnavailable = false;
$totalCount = 0;

foreach ($rows as $row) {
    $unitPrice = (float) $row['price'];
    $qty = (int) $row['quantity'];
    $available = ((int) $row['is_active'] === 1) && ((int) $row['category_active'] === 1) && ((int) $row['is_available'] === 1);
    $lineTotal = round($unitPrice * $qty, 2);

    if ($available) {
        $subtotal += $lineTotal;
    } else {
        $hasUnavailable = true;
    }
    $totalCount += $qty;

    $items[] = [
        'cart_item_id' => (int) $row['cart_item_id'],
        'menu_item_id' => (int) $row['menu_item_id'],
        'name' => $row['name'],
        'category_name' => $row['category_name'],
        'unit_price' => $unitPrice,
        'quantity' => $qty,
        'line_subtotal' => $lineTotal,
        'image_path' => $row['image_path'],
        'dietary_type' => $row['dietary_type'],
        'prep_time_minutes' => (int) $row['prep_time_minutes'],
        'is_available' => $available,
    ];
}

$pricing = calculate_order_pricing($subtotal, $promo);

json_success([
    'items' => $items,
    'item_count' => $totalCount,
    'has_unavailable_items' => $hasUnavailable,
    'pricing' => $pricing,
], 'Cart loaded');
