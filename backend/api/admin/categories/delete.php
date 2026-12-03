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
    json_error('Valid category ID is required.', 422);
}

$catStmt = $pdo->prepare('SELECT * FROM categories WHERE id = :id LIMIT 1');
$catStmt->execute([':id' => $id]);
$cat = $catStmt->fetch();
if (!$cat) {
    json_error('Category not found.', 404);
}

$countStmt = $pdo->prepare('SELECT COUNT(*) FROM menu_items WHERE category_id = :id');
$countStmt->execute([':id' => $id]);
$totalLinked = (int) $countStmt->fetchColumn();

if ($totalLinked > 0) {
    // Preserve relational integrity if dishes reference this category by soft-disabling
    $pdo->prepare('UPDATE categories SET is_active = 0 WHERE id = :id')->execute([':id' => $id]);
    record_audit_log($pdo, $user['id'], 'admin', 'category.disabled', 'category', $id, ['is_active' => (bool) $cat['is_active']], ['is_active' => false]);
    json_success(['soft_disabled' => true], 'Category disabled (existing menu items preserved)');
}

$pdo->prepare('DELETE FROM categories WHERE id = :id')->execute([':id' => $id]);
record_audit_log($pdo, $user['id'], 'admin', 'category.deleted', 'category', $id, ['name' => $cat['name']], null);
json_success(['deleted' => true], 'Category deleted successfully');
