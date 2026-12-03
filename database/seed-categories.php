<?php
/**
 * Development Menu Categories Seeder (Idempotent & Duplicate-Safe)
 *
 * - Uses existing backend/config/database.php connection
 * - If categories table is empty, seeds default categories
 * - Protects against duplicates on every run
 */

require_once __DIR__ . '/../backend/config/env.php';
require_once __DIR__ . '/../backend/config/database.php';

if (php_sapi_name() !== 'cli' && env_val('APP_ENV', 'development') === 'production') {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'message' => 'Seeding is disabled in production.']);
    exit;
}

if (php_sapi_name() !== 'cli' && !headers_sent()) {
    header('Content-Type: application/json; charset=utf-8');
}

try {
    $existingCount = (int) $pdo->query('SELECT COUNT(*) FROM categories')->fetchColumn();

    if ($existingCount > 0) {
        $rows = $pdo->query('SELECT id, name, slug, display_order, is_active FROM categories ORDER BY display_order ASC, id ASC')->fetchAll();
        echo json_encode([
            'success' => true,
            'status' => 'ALREADY EXISTED',
            'message' => 'Categories already exist in database; no duplicate rows inserted.',
            'count' => count($rows),
            'categories' => $rows,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . PHP_EOL;
        exit;
    }

    $samples = [
        ['name' => 'Biryani', 'slug' => 'biryani', 'description' => 'Slow-sealed saffron dum biryanis.', 'display_order' => 1],
        ['name' => 'Starters', 'slug' => 'starters', 'description' => 'Charcoal-grilled kebabs and small plates.', 'display_order' => 2],
        ['name' => 'Main Course', 'slug' => 'main-course', 'description' => 'Slow-simmered regional curries and gravies.', 'display_order' => 3],
        ['name' => 'Rice & Noodles', 'slug' => 'rice-noodles', 'description' => 'Aromatic pulaos and wok-tossed noodles.', 'display_order' => 4],
        ['name' => 'Breads', 'slug' => 'breads', 'description' => 'Hand-stretched tandoori naan and parathas.', 'display_order' => 5],
        ['name' => 'Desserts', 'slug' => 'desserts', 'description' => 'Traditional saffron and khoya sweets.', 'display_order' => 6],
        ['name' => 'Beverages', 'slug' => 'beverages', 'description' => 'Artisanal coolers and traditional thandai.', 'display_order' => 7],
    ];

    $checkStmt = $pdo->prepare('SELECT id FROM categories WHERE name = ? OR slug = ? LIMIT 1');
    $insertStmt = $pdo->prepare(
        'INSERT INTO categories (name, slug, description, display_order, is_active) VALUES (?, ?, ?, ?, 1)'
    );

    $pdo->beginTransaction();
    $created = 0;
    foreach ($samples as $cat) {
        $checkStmt->execute([$cat['name'], $cat['slug']]);
        if (!$checkStmt->fetch()) {
            $insertStmt->execute([$cat['name'], $cat['slug'], $cat['description'], $cat['display_order']]);
            $created++;
        }
    }
    $pdo->commit();

    $rows = $pdo->query('SELECT id, name, slug, display_order, is_active FROM categories ORDER BY display_order ASC, id ASC')->fetchAll();
    echo json_encode([
        'success' => true,
        'status' => 'CREATED',
        'message' => "Created {$created} sample categories.",
        'count' => count($rows),
        'categories' => $rows,
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . PHP_EOL;
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log(date('Y-m-d H:i:s') . ' seed-categories.php ERROR: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to seed categories.']) . PHP_EOL;
    exit(1);
}
