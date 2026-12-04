<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/order_helpers.php';
require_once __DIR__ . '/../../middleware/rbac.php';

register_api_exception_handler();
require_method('POST');

$pdo = Database::getConnection();
$user = require_roles(['admin', 'restaurant'], $pdo);

$input = read_json_body();
$orderId = (int) ($input['order_id'] ?? 0);
if ($orderId <= 0) {
    json_error('Valid order_id is required.', 422);
}

$order = fetch_order_detail($pdo, $orderId);
if (!$order) {
    json_error('Order not found.', 404);
}

if ($user['role'] === 'restaurant' && (int) $order['restaurant_id'] !== (int) $user['restaurant_id']) {
    json_error('Forbidden: You cannot generate an invoice for another kitchen outlet.', 403);
}

if (!is_order_invoice_eligible($order)) {
    json_error('Invoices cannot be generated for cancelled or failed orders.', 409);
}

$result = generate_or_fetch_invoice($pdo, $orderId, $user['id'], $user['role']);
if (!$result || !empty($result['error'])) {
    json_error($result['error'] ?? 'Unable to generate invoice.', 409);
}

json_success([
    'invoice' => $result['invoice'],
    'order' => $result['order'],
], $result['created_now'] ? 'Invoice generated successfully' : 'Existing invoice loaded');
