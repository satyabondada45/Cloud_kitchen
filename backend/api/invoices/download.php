<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/order_helpers.php';
require_once __DIR__ . '/../../helpers/pdf_invoice.php';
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
if ($user['role'] === 'customer' && (int) $order['customer_id'] !== (int) $user['id']) {
    json_error('Forbidden: You can only download invoices for your own orders.', 403);
}
if ($user['role'] === 'restaurant' && (int) $order['restaurant_id'] !== (int) $user['restaurant_id']) {
    json_error('Forbidden: This invoice belongs to another kitchen outlet.', 403);
}

if (!is_order_invoice_eligible($order)) {
    json_error('Invoices cannot be generated or downloaded for cancelled or failed orders.', 409);
}

if (!$order['invoice']) {
    $res = generate_or_fetch_invoice($pdo, $orderId, (int) $user['id'], (string) $user['role']);
    if (!$res || !empty($res['error'])) {
        json_error($res['error'] ?? 'Unable to prepare invoice.', 409);
    }
    $order = $res['order'];
}

$inv = $order['invoice'];
$pdfBytes = build_invoice_pdf($order, $inv);

$safeOrderNumber = preg_replace('/[^A-Za-z0-9_-]/', '', (string) $order['order_number']) ?: ('ORDER' . $orderId);
$filename = 'Sobhas_Home_Food_Invoice_' . $safeOrderNumber . '.pdf';

header('Access-Control-Allow-Origin: ' . env_val('FRONTEND_URL', 'http://localhost:5173'));
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/pdf');
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Content-Length: ' . strlen($pdfBytes));
header('Cache-Control: private, max-age=0, must-revalidate');

echo $pdfBytes;
exit;
