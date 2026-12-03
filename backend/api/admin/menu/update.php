<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/security.php';
require_once __DIR__ . '/../../../helpers/upload.php';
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

$existingStmt = $pdo->prepare('SELECT * FROM menu_items WHERE id = :id LIMIT 1');
$existingStmt->execute([':id' => $id]);
$existing = $existingStmt->fetch();
if (!$existing) {
    json_error('Menu item not found.', 404);
}

// Allow quick toggle-only updates or full form updates
$categoryId = array_key_exists('category_id', $input) ? (int) $input['category_id'] : (int) $existing['category_id'];
$name = array_key_exists('name', $input) ? clean_text($input['name'], 150) : $existing['name'];
$description = array_key_exists('description', $input) ? clean_text($input['description'], 2000) : (string) ($existing['description'] ?? '');
$price = array_key_exists('price', $input) ? (float) $input['price'] : (float) $existing['price'];
$dietaryType = array_key_exists('dietary_type', $input) ? strtolower(clean_text($input['dietary_type'], 20)) : $existing['dietary_type'];
$prepTime = array_key_exists('prep_time_minutes', $input) ? (int) $input['prep_time_minutes'] : (int) $existing['prep_time_minutes'];
$isAvailable = array_key_exists('is_available', $input) ? (filter_var($input['is_available'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0) : (int) $existing['is_available'];
$isFeatured = array_key_exists('is_featured', $input) ? (filter_var($input['is_featured'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0) : (int) $existing['is_featured'];
$isActive = array_key_exists('is_active', $input) ? (filter_var($input['is_active'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0) : (int) $existing['is_active'];

if ($categoryId <= 0) {
    json_error('Category is required.', 422, ['category_id' => 'Category is required.']);
}

$catStmt = $pdo->prepare('SELECT id FROM categories WHERE id = :id LIMIT 1');
$catStmt->execute([':id' => $categoryId]);
if (!$catStmt->fetch()) {
    json_error('Selected category does not exist.', 422, ['category_id' => 'Selected category does not exist.']);
}

if (mb_strlen($name) < 2 || $price <= 0 || $prepTime < 1 || $prepTime > 240) {
    json_error('Invalid menu item fields provided.', 422);
}
if (!in_array($dietaryType, ['veg', 'non_veg', 'vegan', 'egg'], true)) {
    json_error('Invalid dietary type.', 422);
}

$imagePath = $existing['image_path'];
$imageChanged = false;
if (!empty($_FILES['image']) && ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    try {
        $imagePath = handle_menu_image_upload($_FILES['image']);
        $imageChanged = true;
    } catch (InvalidArgumentException $e) {
        json_error($e->getMessage(), 422);
    }
}

$priceRounded = round($price, 2);
$priceChanged = abs($priceRounded - (float) $existing['price']) > 0.001;

$stmt = $pdo->prepare(
    'UPDATE menu_items
     SET category_id = :cid, name = :name, description = :desc, price = :price,
         image_path = :img, dietary_type = :diet, prep_time_minutes = :prep,
         is_available = :avail, is_featured = :feat, is_active = :active, updated_by = :uby
     WHERE id = :id'
);
$stmt->execute([
    ':cid' => $categoryId,
    ':name' => $name,
    ':desc' => $description ?: null,
    ':price' => $priceRounded,
    ':img' => $imagePath,
    ':diet' => $dietaryType,
    ':prep' => $prepTime,
    ':avail' => $isAvailable,
    ':feat' => $isFeatured,
    ':active' => $isActive,
    ':uby' => $user['id'],
    ':id' => $id,
]);

if ($priceChanged) {
    record_audit_log($pdo, $user['id'], 'admin', 'menu.price_updated', 'menu_item', $id, [
        'price' => (float) $existing['price'],
    ], [
        'price' => $priceRounded,
    ]);
}
if ($imageChanged) {
    record_audit_log($pdo, $user['id'], 'admin', 'menu.image_updated', 'menu_item', $id, [
        'image_path' => $existing['image_path'],
    ], [
        'image_path' => $imagePath,
    ]);
}
if (!$priceChanged && !$imageChanged) {
    record_audit_log($pdo, $user['id'], 'admin', 'menu.updated', 'menu_item', $id, [
        'name' => $existing['name'],
        'is_available' => (bool) $existing['is_available'],
        'is_active' => (bool) $existing['is_active'],
    ], [
        'name' => $name,
        'is_available' => (bool) $isAvailable,
        'is_active' => (bool) $isActive,
    ]);
}

json_success(['id' => $id, 'image_path' => $imagePath, 'price' => $priceRounded], 'Menu item updated successfully');
