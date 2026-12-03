<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
$stmt = $pdo->query(
    "SELECT rp.id, rp.kitchen_name, rp.tagline, rp.address_line1, rp.address_line2,
            rp.city, rp.state, rp.postal_code, rp.contact_phone, rp.opening_time,
            rp.closing_time, rp.is_accepting_orders
     FROM restaurant_profiles rp
     INNER JOIN users u ON u.id = rp.user_id
     WHERE u.status = 'active'
     ORDER BY rp.id ASC"
);

$restaurants = array_map(static function (array $row): array {
    return [
        'id' => (int) $row['id'],
        'kitchen_name' => $row['kitchen_name'],
        'tagline' => $row['tagline'],
        'address' => trim(implode(', ', array_filter([$row['address_line1'], $row['address_line2'], $row['city'], $row['state'] . ' - ' . $row['postal_code']]))),
        'contact_phone' => $row['contact_phone'],
        'opening_time' => $row['opening_time'],
        'closing_time' => $row['closing_time'],
        'is_accepting_orders' => (bool) $row['is_accepting_orders'],
    ];
}, $stmt->fetchAll());

json_success(['restaurants' => $restaurants], 'Kitchen outlets fetched');
