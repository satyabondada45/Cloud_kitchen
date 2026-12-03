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
$categoryId = (int) ($input['category_id'] ?? 0);
$name = clean_text($input['name'] ?? '', 150);
$description = clean_text($input['description'] ?? '', 2000);
$price = isset($input['price']) ? (float) $input['price'] : -1;
$dietaryType = strtolower(clean_text($input['dietary_type'] ?? 'veg', 20));
$prepTime = isset($input['prep_time_minutes']) ? (int) $input['prep_time_minutes'] : 20;
$isAvailable = array_key_exists('is_available', $input) ? (filter_var($input['is_available'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0) : 1;
$isFeatured = array_key_exists('is_featured', $input) ? (filter_var($input['is_featured'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0) : 0;

if ($categoryId <= 0) {
    json_error('Category is required.', 422, ['category_id' => 'Category is required.']);
}

$catStmt = $pdo->prepare('SELECT id FROM categories WHERE id = :id LIMIT 1');
$catStmt->execute([':id' => $categoryId]);
if (!$catStmt->fetch()) {
    json_error('Selected category does not exist.', 422, ['category_id' => 'Selected category does not exist.']);
}

if (mb_strlen($name) < 2 || $price <= 0 || $prepTime < 1 || $prepTime > 240) {
    json_error('Please provide valid dish name, positive price, and preparation time.', 422);
}
if (!in_array($dietaryType, ['veg', 'non_veg', 'vegan', 'egg'], true)) {
    json_error('Invalid dietary type.', 422);
}

$imagePath = null;
if (!empty($_FILES['image']) && ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    try {
        $imagePath = handle_menu_image_upload($_FILES['image']);
    } catch (InvalidArgumentException $e) {
        json_error($e->getMessage(), 422);
    }
}

$baseSlug = slugify($name);
$slug = $baseSlug;
$suffix = 1;
$slugCheck = $pdo->prepare('SELECT id FROM menu_items WHERE slug = :slug LIMIT 1');
while (true) {
    $slugCheck->execute([':slug' => $slug]);
    if (!$slugCheck->fetch()) {
        break;
    }
    $slug = $baseSlug . '-' . (++$suffix);
}

$stmt = $pdo->prepare(
    'INSERT INTO menu_items (
        category_id, name, slug, description, price, image_path,
        dietary_type, prep_time_minutes, is_available, is_featured, is_active, created_by, updated_by
     ) VALUES (
        :cid, :name, :slug, :desc, :price, :img,
        :diet, :prep, :avail, :feat, 1, :cby, :uby
     )'
);
$stmt->execute([
    ':cid' => $categoryId,
    ':name' => $name,
    ':slug' => $slug,
    ':desc' => $description ?: null,
    ':price' => round($price, 2),
    ':img' => $imagePath,
    ':diet' => $dietaryType,
    ':prep' => $prepTime,
    ':avail' => $isAvailable,
    ':feat' => $isFeatured,
    ':cby' => $user['id'],
    ':uby' => $user['id'],
]);

$itemId = (int) $pdo->lastInsertId();
record_audit_log($pdo, $user['id'], 'admin', 'menu.created', 'menu_item', $itemId, null, [
    'name' => $name,
    'price' => round($price, 2),
    'image_path' => $imagePath,
]);

json_success(['id' => $itemId, 'image_path' => $imagePath], 'Menu item created successfully', 201);
