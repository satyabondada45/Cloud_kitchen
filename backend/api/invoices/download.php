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
    json_error('Forbidden', 403);
}
if ($user['role'] === 'restaurant' && (int) $order['restaurant_id'] !== (int) $user['restaurant_id']) {
    json_error('Forbidden', 403);
}

if (!$order['invoice']) {
    if ($user['role'] === 'customer') {
        json_error('Invoice is not yet generated for this order.', 404);
    }
    $res = generate_or_fetch_invoice($pdo, $orderId, $user['id'], $user['role']);
    $order = $res['order'];
}

$inv = $order['invoice'];
$esc = static fn($v): string => htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');

$rowsHtml = '';
foreach ($order['items'] as $idx => $item) {
    $rowsHtml .= sprintf(
        '<tr><td>%d</td><td>%s</td><td style="text-align:center">%d</td><td style="text-align:right">₹%s</td><td style="text-align:right">₹%s</td></tr>',
        $idx + 1,
        $esc($item['item_name']),
        (int) $item['quantity'],
        number_format((float) $item['unit_price'], 2),
        number_format((float) $item['subtotal'], 2)
    );
}

$html = <<<HTML
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice {$esc($inv['invoice_number'])} - SHOBA'S HOME FOOD</title>
  <style>
    body { font-family: Georgia, serif; color: #35251F; background: #FFF8ED; margin: 0; padding: 32px; }
    .sheet { max-width: 780px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E7D8C3; padding: 36px; border-radius: 10px; }
    .top { display: flex; justify-content: space-between; border-bottom: 2px solid #641E16; padding-bottom: 18px; margin-bottom: 24px; }
    h1 { margin: 0 0 4px; font-size: 24px; color: #641E16; letter-spacing: 0.03em; }
    .tagline { font-style: italic; color: #B85C38; font-size: 13px; margin-bottom: 6px; }
    .muted { color: #5E473E; font-family: system-ui, sans-serif; font-size: 13px; line-height: 1.5; }
    .grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-family: system-ui, sans-serif; font-size: 14px; }
    th { text-align: left; padding: 10px; background: #F5E9D6; border-bottom: 1px solid #D3BC9E; }
    td { padding: 10px; border-bottom: 1px solid #F0E4D2; }
    .totals { width: 300px; margin-left: auto; margin-top: 18px; font-family: system-ui, sans-serif; font-size: 14px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .totals .grand { font-weight: 700; font-size: 17px; border-top: 2px solid #35251F; padding-top: 8px; margin-top: 6px; color: #641E16; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <h1>SHOBA'S HOME FOOD</h1>
        <div class="tagline">Homemade with Love, Served with Tradition.</div>
        <div class="muted">{$esc($inv['kitchen_address'])}<br/>Phone: {$esc($inv['kitchen_contact'])}<br/>GSTIN: {$esc($inv['kitchen_gst'] ?: 'N/A')}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:20px;font-weight:700;">TAX INVOICE</div>
        <div class="muted">Invoice #: {$esc($inv['invoice_number'])}<br/>Order #: {$esc($order['order_number'])}<br/>Order Date: {$esc($order['order_date'])} {$esc($order['order_time'])}<br/>Issued: {$esc($inv['issued_at'])}</div>
      </div>
    </div>
    <div class="grid">
      <div>
        <strong>Billed To</strong>
        <div class="muted">{$esc($inv['customer_name'])}<br/>{$esc($inv['customer_phone'])}<br/>{$esc($inv['delivery_address'])}</div>
      </div>
      <div style="text-align:right">
        <strong>Status Summary</strong>
        <div class="muted">Payment Status: {$esc(strtoupper($inv['payment_status']))}<br/>Order Status: {$esc($order['status_label'])}<br/>Method: {$esc(strtoupper($order['payment_method']))}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr><th>#</th><th>Dish</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Subtotal</th></tr>
      </thead>
      <tbody>{$rowsHtml}</tbody>
    </table>
    <div class="totals">
      <div><span>Subtotal</span><span>₹{$esc(number_format((float)$inv['subtotal'], 2))}</span></div>
      <div><span>Tax ({$esc(number_format((float)$inv['tax_rate'], 2))}%)</span><span>₹{$esc(number_format((float)$inv['tax_amount'], 2))}</span></div>
      <div><span>Delivery Charges</span><span>₹{$esc(number_format((float)$inv['delivery_fee'], 2))}</span></div>
      <div><span>Discount</span><span>-₹{$esc(number_format((float)$inv['discount_amount'], 2))}</span></div>
      <div class="grand"><span>Grand Total</span><span>₹{$esc(number_format((float)$inv['grand_total'], 2))}</span></div>
    </div>
  </div>
</body>
</html>
HTML;

header('Access-Control-Allow-Origin: ' . env_val('FRONTEND_URL', 'http://localhost:5173'));
header('Access-Control-Allow-Credentials: true');
header('Content-Type: text/html; charset=utf-8');
header('Content-Disposition: attachment; filename="Invoice-' . preg_replace('/[^A-Za-z0-9\-]/', '', $order['order_number']) . '.html"');
echo $html;
exit;
