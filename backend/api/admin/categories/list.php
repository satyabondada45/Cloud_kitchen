<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
require_roles(['admin'], $pdo);

$stmt = $pdo->query(
    'SELECT c.*, COUNT(mi.id) AS active_item_count
     FROM categories c
     LEFT JOIN menu_items mi ON mi.category_id = c.id AND mi.is_active = 1
     GROUP BY c.id
     ORDER BY c.display_order ASC, c.name ASC'
);

$categories = array_map(static function (array $row): array {
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'slug' => $row['slug'],
        'description' => $row['description'],
        'display_order' => (int) $row['display_order'],
        'is_active' => (bool) $row['is_active'],
        'active_item_count' => (int) $row['active_item_count'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
    ];
}, $stmt->fetchAll());

json_success(['categories' => $categories], 'Categories loaded');
