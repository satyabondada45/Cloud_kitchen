<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/order_helpers.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
$user = require_roles(['restaurant'], $pdo);

$restaurantId = (int) ($user['restaurant_id'] ?? 0);
$orderId = (int) ($_GET['id'] ?? 0);
if ($orderId <= 0) {
    json_error('Valid order ID is required.', 422);
}

$order = fetch_order_detail($pdo, $orderId);
if (!$order) {
    json_error('Order not found.', 404);
}
if ((int) $order['restaurant_id'] !== $restaurantId) {
    json_error('Forbidden: This order belongs to another kitchen outlet.', 403);
}

json_success(['order' => $order], 'Order details loaded');
