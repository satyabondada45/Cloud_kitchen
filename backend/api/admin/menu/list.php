<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/security.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
require_roles(['admin'], $pdo);

$includeDeleted = isset($_GET['include_archived']) && $_GET['include_archived'] === '1';
$search = clean_text($_GET['search'] ?? '', 120);
$categoryId = isset($_GET['category_id']) && ctype_digit((string) $_GET['category_id']) ? (int) $_GET['category_id'] : 0;

$where = [];
$params = [];

if (!$includeDeleted) {
    $where[] = 'mi.is_active = 1';
}
if ($categoryId > 0) {
    $where[] = 'mi.category_id = :cid';
    $params[':cid'] = $categoryId;
}
if ($search !== '') {
    $where[] = '(mi.name LIKE :q1 OR mi.description LIKE :q2)';
    $like = '%' . $search . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
}

$whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

$sql = "SELECT mi.*, c.name AS category_name, c.slug AS category_slug
        FROM menu_items mi
        LEFT JOIN categories c ON c.id = mi.category_id
        {$whereSql}
        ORDER BY mi.is_active DESC, COALESCE(c.display_order, 999) ASC, mi.name ASC";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

$items = array_map(static function (array $row): array {
    return [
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
        'is_active' => (bool) $row['is_active'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
    ];
}, $stmt->fetchAll());

json_success(['items' => $items], 'Admin menu items loaded');
