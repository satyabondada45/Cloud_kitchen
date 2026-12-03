<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';

register_api_exception_handler('Unable to load categories.');
require_method('GET');

$pdo = Database::getConnection();
$stmt = $pdo->query(
    'SELECT c.id, c.name, c.slug, c.description, c.display_order, c.is_active,
            COUNT(mi.id) AS item_count
     FROM categories c
     LEFT JOIN menu_items mi ON mi.category_id = c.id AND mi.is_active = 1
     WHERE c.is_active = 1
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
        'item_count' => (int) $row['item_count'],
    ];
}, $stmt->fetchAll());

json_success(['categories' => $categories], 'Categories fetched');
