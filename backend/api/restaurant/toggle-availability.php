<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/audit.php';
require_once __DIR__ . '/../../middleware/rbac.php';

register_api_exception_handler();
require_method('POST');

$pdo = Database::getConnection();
$user = require_roles(['restaurant'], $pdo);

$restaurantId = (int) ($user['restaurant_id'] ?? 0);
if ($restaurantId <= 0) {
    json_error('No cloud kitchen profile is linked to this account.', 403);
}

$input = read_json_body();
$isAccepting = !empty($input['is_accepting_orders']) ? 1 : 0;

$pdo->prepare('UPDATE restaurant_profiles SET is_accepting_orders = :acc WHERE id = :rid')
    ->execute([':acc' => $isAccepting, ':rid' => $restaurantId]);

record_audit_log($pdo, $user['id'], 'restaurant', 'restaurant.availability_updated', 'restaurant_profile', $restaurantId, null, [
    'is_accepting_orders' => (bool) $isAccepting,
]);

json_success(['is_accepting_orders' => (bool) $isAccepting], $isAccepting ? 'Kitchen is now accepting orders' : 'Kitchen paused incoming orders');
