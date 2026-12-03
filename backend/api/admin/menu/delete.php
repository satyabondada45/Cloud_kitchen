<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/audit.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('POST');

$pdo = Database::getConnection();
$user = require_roles(['admin'], $pdo);

$input = read_json_body();
$id = (int) ($input['id'] ?? 0);
if ($id <= 0) {
    json_error('Valid menu item ID is required.', 422);
}

$stmt = $pdo->prepare('SELECT id, name, is_active FROM menu_items WHERE id = :id LIMIT 1');
$stmt->execute([':id' => $id]);
$item = $stmt->fetch();
if (!$item) {
    json_error('Menu item not found.', 404);
}

// Soft delete preserves historical order_items and invoices integrity
$pdo->beginTransaction();
$pdo->prepare('UPDATE menu_items SET is_active = 0, is_available = 0, updated_by = :uby WHERE id = :id')
    ->execute([':uby' => $user['id'], ':id' => $id]);
$pdo->prepare('DELETE FROM cart_items WHERE menu_item_id = :id')->execute([':id' => $id]);

record_audit_log($pdo, $user['id'], 'admin', 'menu.soft_deleted', 'menu_item', $id, [
    'name' => $item['name'],
    'is_active' => (bool) $item['is_active'],
], [
    'is_active' => false,
]);
$pdo->commit();

json_success(['id' => $id], 'Menu item archived safely (historical orders preserved)');
