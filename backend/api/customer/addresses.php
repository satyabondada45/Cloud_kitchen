<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';
require_once __DIR__ . '/../../middleware/rbac.php';

register_api_exception_handler();
$method = require_method(['GET', 'POST']);

$pdo = Database::getConnection();
$user = require_roles(['customer'], $pdo);

if ($method === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT * FROM customer_addresses WHERE user_id = :uid ORDER BY is_default DESC, id DESC'
    );
    $stmt->execute([':uid' => $user['id']]);
    $addresses = array_map(static function (array $row): array {
        $row['id'] = (int) $row['id'];
        $row['user_id'] = (int) $row['user_id'];
        $row['is_default'] = (bool) $row['is_default'];
        return $row;
    }, $stmt->fetchAll());

    json_success(['addresses' => $addresses], 'Addresses fetched');
}

$input = read_json_body();
$action = strtolower(clean_text($input['action'] ?? 'create', 20));

if ($action === 'delete') {
    $id = (int) ($input['id'] ?? 0);
    $pdo->prepare('DELETE FROM customer_addresses WHERE id = :id AND user_id = :uid')
        ->execute([':id' => $id, ':uid' => $user['id']]);
    json_success([], 'Address deleted');
}

if ($action === 'set_default') {
    $id = (int) ($input['id'] ?? 0);
    $pdo->beginTransaction();
    $pdo->prepare('UPDATE customer_addresses SET is_default = 0 WHERE user_id = :uid')->execute([':uid' => $user['id']]);
    $pdo->prepare('UPDATE customer_addresses SET is_default = 1 WHERE id = :id AND user_id = :uid')
        ->execute([':id' => $id, ':uid' => $user['id']]);
    $pdo->commit();
    json_success([], 'Default address updated');
}

$label = clean_text($input['label'] ?? 'Home', 50);
$recipientName = clean_text($input['recipient_name'] ?? $user['name'], 120);
$recipientPhone = clean_text($input['recipient_phone'] ?? $user['phone'], 30);
$line1 = clean_text($input['address_line1'] ?? '', 255);
$line2 = clean_text($input['address_line2'] ?? '', 255);
$landmark = clean_text($input['landmark'] ?? '', 150);
$city = clean_text($input['city'] ?? '', 100);
$state = clean_text($input['state'] ?? '', 100);
$postalCode = clean_text($input['postal_code'] ?? '', 20);
$isDefault = !empty($input['is_default']) ? 1 : 0;

if ($line1 === '' || $city === '' || $state === '' || $postalCode === '' || !is_valid_phone($recipientPhone)) {
    json_error('Please complete all required delivery address fields.', 422);
}

$pdo->beginTransaction();
if ($isDefault) {
    $pdo->prepare('UPDATE customer_addresses SET is_default = 0 WHERE user_id = :uid')->execute([':uid' => $user['id']]);
}

$stmt = $pdo->prepare(
    'INSERT INTO customer_addresses (user_id, label, recipient_name, recipient_phone, address_line1, address_line2, landmark, city, state, postal_code, is_default)
     VALUES (:uid, :label, :rname, :rphone, :l1, :l2, :landmark, :city, :state, :postal, :def)'
);
$stmt->execute([
    ':uid' => $user['id'],
    ':label' => $label ?: 'Home',
    ':rname' => $recipientName,
    ':rphone' => $recipientPhone,
    ':l1' => $line1,
    ':l2' => $line2 ?: null,
    ':landmark' => $landmark ?: null,
    ':city' => $city,
    ':state' => $state,
    ':postal' => $postalCode,
    ':def' => $isDefault,
]);
$newId = (int) $pdo->lastInsertId();
$pdo->commit();

json_success(['id' => $newId], 'Address saved successfully', 201);
