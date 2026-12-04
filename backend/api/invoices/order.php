<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/order_helpers.php';
require_once __DIR__ . '/../../middleware/rbac.php';

register_api_exception_handler();
require_method('GET');

$pdo = Database::getConnection();
$user = require_roles(['admin', 'restaurant', 'customer'], $pdo);

$orderId = (int) ($_GET['order_id'] ?? 0);
if ($orderId <= 0) {
    json_error('Valid order_id is required.', 422);
}

$order = fetch_order_detail($pdo, $orderId);
if (!$order) {
    json_error('Order not found.', 404);
}

if ($user['role'] === 'customer' && (int) $order['customer_id'] !== $user['id']) {
    json_error('Forbidden: You can only view invoices for your own orders.', 403);
}
if ($user['role'] === 'restaurant' && (int) $order['restaurant_id'] !== (int) $user['restaurant_id']) {
    json_error('Forbidden: This invoice belongs to another kitchen outlet.', 403);
}

if (!$order['invoice']) {
    if (!is_order_invoice_eligible($order)) {
        json_error('Invoices are not available for cancelled or failed orders.', 409);
    }
    $res = generate_or_fetch_invoice($pdo, $orderId, (int) $user['id'], (string) $user['role']);
    if (!$res || !empty($res['error'])) {
        json_error($res['error'] ?? 'Unable to load invoice.', 409);
    }
    $order = $res['order'];
}

json_success([
    'invoice' => $order['invoice'],
    'order' => $order,
], 'Invoice retrieved');
