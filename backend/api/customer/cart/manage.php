<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/security.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('POST');

$pdo = Database::getConnection();
$user = require_roles(['customer'], $pdo);

$input = read_json_body();
$action = strtolower(clean_text($input['action'] ?? 'add', 20));
$menuItemId = isset($input['menu_item_id']) ? (int) $input['menu_item_id'] : 0;
$quantity = isset($input['quantity']) ? (int) $input['quantity'] : 1;

if ($action === 'clear') {
    $pdo->prepare('DELETE FROM cart_items WHERE user_id = :uid')->execute([':uid' => $user['id']]);
    json_success(['item_count' => 0], 'Cart cleared');
}

if ($menuItemId <= 0) {
    json_error('Valid menu item ID is required.', 422);
}

if ($action === 'remove') {
    $pdo->prepare('DELETE FROM cart_items WHERE user_id = :uid AND menu_item_id = :mid')
        ->execute([':uid' => $user['id'], ':mid' => $menuItemId]);
    json_success([], 'Item removed from cart');
}

// Validate menu item exists, is active, and is available
$itemStmt = $pdo->prepare(
    'SELECT mi.id, mi.name, mi.is_active, mi.is_available, c.is_active AS category_active
     FROM menu_items mi
     INNER JOIN categories c ON c.id = mi.category_id
     WHERE mi.id = :id
     LIMIT 1'
);
$itemStmt->execute([':id' => $menuItemId]);
$item = $itemStmt->fetch();

if (!$item || (int) $item['is_active'] !== 1 || (int) $item['category_active'] !== 1) {
    json_error('Menu item not found or no longer active.', 404);
}
if ((int) $item['is_available'] !== 1) {
    json_error($item['name'] . ' is currently unavailable.', 409);
}

if ($action === 'add') {
    if ($quantity < 1 || $quantity > 50) {
        json_error('Quantity must be between 1 and 50.', 422);
    }

    $upsert = $pdo->prepare(
        'INSERT INTO cart_items (user_id, menu_item_id, quantity)
         VALUES (:uid, :mid, :qty)
         ON DUPLICATE KEY UPDATE quantity = LEAST(50, quantity + VALUES(quantity))'
    );
    $upsert->execute([':uid' => $user['id'], ':mid' => $menuItemId, ':qty' => $quantity]);
    json_success([], $item['name'] . ' added to cart');
}

if ($action === 'update') {
    if ($quantity <= 0) {
        $pdo->prepare('DELETE FROM cart_items WHERE user_id = :uid AND menu_item_id = :mid')
            ->execute([':uid' => $user['id'], ':mid' => $menuItemId]);
        json_success([], 'Item removed from cart');
    }
    if ($quantity > 50) {
        json_error('Maximum 50 units per dish.', 422);
    }

    $upd = $pdo->prepare(
        'UPDATE cart_items SET quantity = :qty WHERE user_id = :uid AND menu_item_id = :mid'
    );
    $upd->execute([':qty' => $quantity, ':uid' => $user['id'], ':mid' => $menuItemId]);
    json_success([], 'Cart quantity updated');
}

json_error('Unsupported cart action.', 400);
