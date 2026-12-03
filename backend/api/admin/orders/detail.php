<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/order_helpers.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
require_roles(['admin'], $pdo);

$orderId = (int) ($_GET['id'] ?? 0);
if ($orderId <= 0) {
    json_error('Valid order ID is required.', 422);
}

$order = fetch_order_detail($pdo, $orderId);
if (!$order) {
    json_error('Order not found.', 404);
}

json_success(['order' => $order], 'Order details loaded');
