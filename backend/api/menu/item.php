<?php
/**
 * GET /api/menu/item.php?id=...
 * Returns single active menu item details from the centralized menu_items table.
 */
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';

register_api_exception_handler('Unable to load dish details.');
require_method('GET');

$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
if ($id <= 0) {
    json_error('Valid menu item ID is required.', 422);
}

$pdo = Database::getConnection();
$stmt = $pdo->prepare(
    'SELECT mi.id, mi.category_id, mi.name, mi.slug, mi.description, mi.price,
            mi.image_path, mi.dietary_type, mi.prep_time_minutes,
            mi.is_available, mi.is_featured, mi.updated_at,
            c.name AS category_name, c.slug AS category_slug
     FROM menu_items mi
     INNER JOIN categories c ON c.id = mi.category_id
     WHERE mi.id = :id AND mi.is_active = 1 AND c.is_active = 1
     LIMIT 1'
);
$stmt->execute([':id' => $id]);
$row = $stmt->fetch();

if (!$row) {
    json_error('Menu item not found.', 404);
}

json_success([
    'item' => [
        'id' => (int) $row['id'],
        'category_id' => (int) $row['category_id'],
        'category_name' => $row['category_name'],
        'category_slug' => $row['category_slug'],
        'name' => $row['name'],
        'slug' => $row['slug'],
        'description' => $row['description'],
        'price' => (float) $row['price'],
        'image_path' => $row['image_path'],
        'dietary_type' => $row['dietary_type'],
        'prep_time_minutes' => (int) $row['prep_time_minutes'],
        'is_available' => (bool) $row['is_available'],
        'is_featured' => (bool) $row['is_featured'],
        'updated_at' => $row['updated_at'],
    ],
], 'Menu item fetched');
