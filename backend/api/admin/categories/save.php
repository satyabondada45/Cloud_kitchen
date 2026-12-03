<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/security.php';
require_once __DIR__ . '/../../../helpers/audit.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('POST');

$pdo = Database::getConnection();
$user = require_roles(['admin'], $pdo);

$input = read_json_body();
$id = isset($input['id']) && (int) $input['id'] > 0 ? (int) $input['id'] : null;
$name = clean_text($input['name'] ?? '', 100);
$description = clean_text($input['description'] ?? '', 500);
$displayOrder = isset($input['display_order']) ? (int) $input['display_order'] : 0;
$isActive = array_key_exists('is_active', $input) ? (!empty($input['is_active']) ? 1 : 0) : 1;

if (mb_strlen($name) < 2) {
    json_error('Category name must be at least 2 characters.', 422);
}

$slug = slugify($name);

if ($id === null) {
    $dup = $pdo->prepare('SELECT id FROM categories WHERE name = :name OR slug = :slug LIMIT 1');
    $dup->execute([':name' => $name, ':slug' => $slug]);
    if ($dup->fetch()) {
        json_error('A category with this name already exists.', 409);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO categories (name, slug, description, display_order, is_active)
         VALUES (:name, :slug, :desc, :ord, :active)'
    );
    $stmt->execute([
        ':name' => $name,
        ':slug' => $slug,
        ':desc' => $description ?: null,
        ':ord' => $displayOrder,
        ':active' => $isActive,
    ]);
    $newId = (int) $pdo->lastInsertId();
    record_audit_log($pdo, $user['id'], 'admin', 'category.created', 'category', $newId, null, [
        'name' => $name,
        'is_active' => (bool) $isActive,
    ]);
    json_success(['id' => $newId], 'Category created successfully', 201);
}

$existingStmt = $pdo->prepare('SELECT * FROM categories WHERE id = :id LIMIT 1');
$existingStmt->execute([':id' => $id]);
$existing = $existingStmt->fetch();
if (!$existing) {
    json_error('Category not found.', 404);
}

$dup = $pdo->prepare('SELECT id FROM categories WHERE (name = :name OR slug = :slug) AND id != :id LIMIT 1');
$dup->execute([':name' => $name, ':slug' => $slug, ':id' => $id]);
if ($dup->fetch()) {
    json_error('Another category already uses this name.', 409);
}

$stmt = $pdo->prepare(
    'UPDATE categories SET name = :name, slug = :slug, description = :desc, display_order = :ord, is_active = :active WHERE id = :id'
);
$stmt->execute([
    ':name' => $name,
    ':slug' => $slug,
    ':desc' => $description ?: null,
    ':ord' => $displayOrder,
    ':active' => $isActive,
    ':id' => $id,
]);

record_audit_log($pdo, $user['id'], 'admin', 'category.updated', 'category', $id, [
    'name' => $existing['name'],
    'is_active' => (bool) $existing['is_active'],
], [
    'name' => $name,
    'is_active' => (bool) $isActive,
]);

json_success(['id' => $id], 'Category updated successfully');
