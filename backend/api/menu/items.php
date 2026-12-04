<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';

register_api_exception_handler('Unable to load menu items.');
$method = require_method(['GET', 'POST']);

if ($method === 'POST') {
    require_once __DIR__ . '/../admin/menu/create.php';
    exit;
}

$pdo = Database::getConnection();

$categoryParam = clean_text($_GET['category'] ?? '', 120);
$categoryIdParam = isset($_GET['category_id']) && ctype_digit((string) $_GET['category_id']) ? (int) $_GET['category_id'] : 0;
$searchParam = clean_text($_GET['search'] ?? '', 120);
$dietaryParam = clean_text($_GET['dietary'] ?? '', 30);
$featuredOnly = isset($_GET['featured']) && $_GET['featured'] === '1';
$availableParam = $_GET['available'] ?? null;

$where = ['mi.is_active = 1', 'c.is_active = 1'];
$params = [];

if ($categoryIdParam > 0) {
    $where[] = 'mi.category_id = :category_id';
    $params[':category_id'] = $categoryIdParam;
} elseif ($categoryParam !== '' && strtolower($categoryParam) !== 'all') {
    if (ctype_digit($categoryParam)) {
        $where[] = 'mi.category_id = :category_id';
        $params[':category_id'] = (int) $categoryParam;
    } else {
        $where[] = 'c.slug = :category_slug';
        $params[':category_slug'] = $categoryParam;
    }
}

if ($availableParam === '1' || $availableParam === 'true') {
    $where[] = 'mi.is_available = 1';
} elseif ($availableParam === '0' || $availableParam === 'false') {
    $where[] = 'mi.is_available = 0';
}

if ($searchParam !== '') {
    $where[] = '(mi.name LIKE :search_name OR mi.description LIKE :search_desc OR c.name LIKE :search_cat)';
    $like = '%' . $searchParam . '%';
    $params[':search_name'] = $like;
    $params[':search_desc'] = $like;
    $params[':search_cat'] = $like;
}

if (in_array($dietaryParam, ['veg', 'non_veg', 'vegan', 'egg'], true)) {
    $where[] = 'mi.dietary_type = :dietary';
    $params[':dietary'] = $dietaryParam;
}

if ($featuredOnly) {
    $where[] = 'mi.is_featured = 1';
}

$sql = 'SELECT mi.id, mi.category_id, mi.name, mi.slug, mi.description, mi.price,
               mi.image_path, mi.dietary_type, mi.prep_time_minutes,
               mi.is_available, mi.is_featured, mi.updated_at,
               c.name AS category_name, c.slug AS category_slug
        FROM menu_items mi
        INNER JOIN categories c ON c.id = mi.category_id
        WHERE ' . implode(' AND ', $where) . '
        ORDER BY c.display_order ASC, mi.is_featured DESC, mi.name ASC';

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
        'updated_at' => $row['updated_at'],
    ];
}, $stmt->fetchAll());

json_success(['items' => $items], 'Menu items fetched');
