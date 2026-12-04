<?php
/**
 * Development RBAC User Seeder (Idempotent & Safe to Re-Run)
 *
 * - Connects via backend/config/database.php (never hard-codes credentials)
 * - Reads actual role IDs from `roles` (never assumes 1, 2, 3)
 * - Hashes passwords via password_hash($password, PASSWORD_DEFAULT)
 * - Prevents duplicate accounts by checking email first
 */

require_once __DIR__ . '/../backend/config/env.php';
require_once __DIR__ . '/../backend/config/database.php';

if (php_sapi_name() !== 'cli' && env_val('APP_ENV', 'development') === 'production') {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'message' => 'Seeding is disabled in production.']);
    exit;
}

$isCli = php_sapi_name() === 'cli';
if (!$isCli && !headers_sent()) {
    header('Content-Type: application/json; charset=utf-8');
}

try {
    $pdo->beginTransaction();

    // 1. Ensure canonical RBAC roles exist without assuming primary key IDs
    $canonicalRoles = [
        ['slug' => 'admin', 'name' => 'Platform Administrator', 'description' => 'Full oversight of centralized menu, categories, orders, restaurants, and revenue analytics'],
        ['slug' => 'restaurant', 'name' => 'Cloud Kitchen Partner', 'description' => 'Manages incoming orders, preparation times, kitchen status flow, and order invoices'],
        ['slug' => 'customer', 'name' => 'Registered Customer', 'description' => 'Browses centralized menu, manages cart, places orders, tracks live preparation, and views invoices'],
    ];

    $roleCheckStmt = $pdo->prepare('SELECT id FROM roles WHERE slug = ? LIMIT 1');
    $roleInsertStmt = $pdo->prepare('INSERT INTO roles (slug, name, description) VALUES (?, ?, ?)');

    foreach ($canonicalRoles as $r) {
        $roleCheckStmt->execute([$r['slug']]);
        if (!$roleCheckStmt->fetch()) {
            $roleInsertStmt->execute([$r['slug'], $r['name'], $r['description']]);
        }
    }

    // 2. Query actual role IDs from MySQL
    $roleRows = $pdo->query('SELECT id, slug FROM roles ORDER BY id ASC')->fetchAll();
    $roleMap = [];
    foreach ($roleRows as $row) {
        $roleMap[$row['slug']] = (int) $row['id'];
    }

    foreach (['admin', 'restaurant', 'customer'] as $requiredSlug) {
        if (!isset($roleMap[$requiredSlug])) {
            throw new RuntimeException("Required role '{$requiredSlug}' was not found in roles table.");
        }
    }

    // 3. Define the three development RBAC accounts
    $sampleUsers = [
        [
            'name' => 'Cloud Kitchen Admin',
            'email' => 'admin@cloudkitchen.local',
            'phone' => '9000000001',
            'password' => 'Admin@12345',
            'role' => 'admin',
        ],
        [
            'name' => 'Cloud Kitchen Restaurant',
            'email' => 'restaurant@cloudkitchen.local',
            'phone' => '9000000002',
            'password' => 'Restaurant@12345',
            'role' => 'restaurant',
        ],
        [
            'name' => 'Test Customer',
            'email' => 'customer@cloudkitchen.local',
            'phone' => '9000000003',
            'password' => 'Customer@12345',
            'role' => 'customer',
        ],
    ];

    $findUserStmt = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $insertUserStmt = $pdo->prepare(
        "INSERT INTO users (
            role_id, role, name, email, phone, password_hash, status,
            reset_token_hash, reset_token_expires_at, last_login_at
         ) VALUES (?, ?, ?, ?, ?, ?, 'active', NULL, NULL, NULL)"
    );
    $updateUserStmt = $pdo->prepare(
        "UPDATE users
         SET role_id = ?, role = ?, name = ?, phone = ?, password_hash = ?, status = 'active'
         WHERE id = ?"
    );

    $results = [];
    $userIdsByEmail = [];

    foreach ($sampleUsers as $u) {
        $roleSlug = $u['role'];
        $roleId = $roleMap[$roleSlug];
        $passwordHash = password_hash($u['password'], PASSWORD_DEFAULT);

        $findUserStmt->execute([$u['email']]);
        $existing = $findUserStmt->fetch();

        if ($existing) {
            $userId = (int) $existing['id'];
            $updateUserStmt->execute([$roleId, $roleSlug, $u['name'], $u['phone'], $passwordHash, $userId]);
            $results[] = ['email' => $u['email'], 'action' => 'updated_existing', 'id' => $userId, 'role_id' => $roleId];
        } else {
            $insertUserStmt->execute([$roleId, $roleSlug, $u['name'], $u['email'], $u['phone'], $passwordHash]);
            $userId = (int) $pdo->lastInsertId();
            $results[] = ['email' => $u['email'], 'action' => 'inserted', 'id' => $userId, 'role_id' => $roleId];
        }

        $userIdsByEmail[$u['email']] = $userId;
    }

    // 4. Ensure the sample restaurant user has a linked restaurant_profiles record (duplicate-safe)
    $restUserId = $userIdsByEmail['restaurant@cloudkitchen.local'];
    $restCheck = $pdo->prepare('SELECT id FROM restaurant_profiles WHERE user_id = ? LIMIT 1');
    $restCheck->execute([$restUserId]);
    if (!$restCheck->fetch()) {
        $restInsert = $pdo->prepare(
            "INSERT INTO restaurant_profiles (
                user_id, kitchen_name, tagline, address_line1, address_line2,
                city, state, postal_code, contact_phone, contact_email, gst_number,
                opening_time, closing_time, is_accepting_orders
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '10:00:00', '23:30:00', 1)"
        );
        $restInsert->execute([
            $restUserId,
            'Shoba\'s Home Food - Central Kitchen',
            'Homemade with Love, Served with Tradition.',
            '42 Residency Road, Shanthala Nagar',
            'Ashok Nagar',
            'Bengaluru',
            'Karnataka',
            '560025',
            '9000000002',
            'restaurant@cloudkitchen.local',
            '29AABCS1429B1Z5',
        ]);
    }

    // 5. Ensure the sample customer has a default delivery address (duplicate-safe)
    $custUserId = $userIdsByEmail['customer@cloudkitchen.local'];
    $addrCheck = $pdo->prepare('SELECT id FROM customer_addresses WHERE user_id = ? LIMIT 1');
    $addrCheck->execute([$custUserId]);
    if (!$addrCheck->fetch()) {
        $addrInsert = $pdo->prepare(
            'INSERT INTO customer_addresses (
                user_id, label, recipient_name, recipient_phone,
                address_line1, address_line2, landmark, city, state, postal_code, is_default
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)'
        );
        $addrInsert->execute([
            $custUserId,
            'Home',
            'Test Customer',
            '9000000003',
            'Apt 402, Rosewood Manor',
            '12th Main, Koramangala 4th Block',
            'Near Sony Signal',
            'Bengaluru',
            'Karnataka',
            '560034',
        ]);
    }

    $pdo->commit();

    // 6. Verify users (never selecting or returning password_hash)
    $verifiedUsers = $pdo->query(
        'SELECT id, role_id, role, name, email, phone, status FROM users ORDER BY id ASC'
    )->fetchAll();

    $output = [
        'success' => true,
        'message' => 'Sample RBAC users seeded safely.',
        'roles' => $roleMap,
        'actions' => $results,
        'users' => $verifiedUsers,
    ];

    echo json_encode($output, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . PHP_EOL;
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log(date('Y-m-d H:i:s') . ' seed-users.php ERROR: ' . $e->getMessage());
    if (!$isCli) {
        http_response_code(500);
    }
    echo json_encode([
        'success' => false,
        'message' => 'Failed to seed sample users: ' . $e->getMessage(),
    ], JSON_PRETTY_PRINT) . PHP_EOL;
    exit(1);
}
