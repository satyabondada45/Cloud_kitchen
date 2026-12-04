<?php
/**
 * Shared Order, Pricing, Lifecycle, and Invoice Helpers
 */

require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/audit.php';

const ORDER_STATUS_LABELS = [
    'order_placed'      => 'Order Placed',
    'order_received'    => 'Order Received',
    'accepted'          => 'Accepted',
    'started_preparing' => 'Started Preparing',
    'ready'             => 'Ready',
    'out_for_delivery'  => 'Out for Delivery',
    'delivered'         => 'Delivered',
    'cancelled'         => 'Cancelled',
];

const ORDER_TRANSITIONS = [
    'order_placed'      => ['order_received', 'accepted', 'cancelled'],
    'order_received'    => ['accepted', 'cancelled'],
    'accepted'          => ['started_preparing', 'cancelled'],
    'started_preparing' => ['ready', 'cancelled'],
    'ready'             => ['out_for_delivery'],
    'out_for_delivery'  => ['delivered'],
    'delivered'         => [],
    'cancelled'         => [],
];

const ORDER_TIMESTAMP_COLUMNS = [
    'order_received'    => 'received_at',
    'accepted'          => 'accepted_at',
    'started_preparing' => 'preparing_at',
    'ready'             => 'ready_at',
    'out_for_delivery'  => 'delivery_at',
    'delivered'         => 'completed_at',
    'cancelled'         => 'cancelled_at',
];

function calculate_order_pricing(float $subtotal, ?string $promoCode = null): array
{
    $subtotal = round($subtotal, 2);
    $taxRate = (float) env_val('DEFAULT_TAX_RATE', '5.00');
    $baseDeliveryFee = (float) env_val('DEFAULT_DELIVERY_FEE', '40.00');
    $freeThreshold = (float) env_val('FREE_DELIVERY_THRESHOLD', '499.00');

    $discount = 0.00;
    $appliedPromo = null;
    $code = strtoupper(trim((string) $promoCode));

    if ($code === 'WELCOME10' && $subtotal > 0) {
        $discount = min(round($subtotal * 0.10, 2), 100.00);
        $appliedPromo = 'WELCOME10';
    } elseif ($code === 'FEAST50' && $subtotal >= 300.00) {
        $discount = 50.00;
        $appliedPromo = 'FEAST50';
    }

    $taxable = max(0.00, $subtotal - $discount);
    $taxAmount = round($taxable * ($taxRate / 100.0), 2);
    $deliveryFee = ($subtotal <= 0 || $subtotal >= $freeThreshold) ? 0.00 : $baseDeliveryFee;
    $grandTotal = round($taxable + $taxAmount + $deliveryFee, 2);

    return [
        'subtotal' => $subtotal,
        'tax_rate' => $taxRate,
        'tax_amount' => $taxAmount,
        'delivery_fee' => $deliveryFee,
        'free_delivery_threshold' => $freeThreshold,
        'discount_amount' => $discount,
        'promo_code' => $appliedPromo,
        'grand_total' => $grandTotal,
    ];
}

function fetch_order_detail(PDO $pdo, int $orderId): ?array
{
    $stmt = $pdo->prepare(
        'SELECT o.*,
                u.email AS customer_email,
                rp.kitchen_name, rp.tagline AS kitchen_tagline,
                rp.address_line1 AS kitchen_address_line1, rp.address_line2 AS kitchen_address_line2,
                rp.city AS kitchen_city, rp.state AS kitchen_state, rp.postal_code AS kitchen_postal_code,
                rp.contact_phone AS kitchen_phone, rp.contact_email AS kitchen_email, rp.gst_number AS kitchen_gst
         FROM orders o
         INNER JOIN users u ON u.id = o.customer_id
         INNER JOIN restaurant_profiles rp ON rp.id = o.restaurant_id
         WHERE o.id = :id
         LIMIT 1'
    );
    $stmt->execute([':id' => $orderId]);
    $order = $stmt->fetch();
    if (!$order) {
        return null;
    }

    $itemsStmt = $pdo->prepare(
        'SELECT oi.*, mi.image_path AS current_menu_image, mi.price AS current_menu_price, mi.is_active AS menu_item_active
         FROM order_items oi
         LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id
         WHERE oi.order_id = :order_id
         ORDER BY oi.id ASC'
    );
    $itemsStmt->execute([':order_id' => $orderId]);
    $items = $itemsStmt->fetchAll();

    $histStmt = $pdo->prepare(
        'SELECT osh.*, u.name AS changed_by_name
         FROM order_status_history osh
         LEFT JOIN users u ON u.id = osh.changed_by
         WHERE osh.order_id = :order_id
         ORDER BY osh.created_at ASC, osh.id ASC'
    );
    $histStmt->execute([':order_id' => $orderId]);
    $history = $histStmt->fetchAll();

    $payStmt = $pdo->prepare('SELECT * FROM payments WHERE order_id = :order_id ORDER BY id DESC LIMIT 1');
    $payStmt->execute([':order_id' => $orderId]);
    $payment = $payStmt->fetch() ?: null;

    $invStmt = $pdo->prepare('SELECT * FROM invoices WHERE order_id = :order_id LIMIT 1');
    $invStmt->execute([':order_id' => $orderId]);
    $invoice = $invStmt->fetch() ?: null;

    $order['id'] = (int) $order['id'];
    $order['customer_id'] = (int) $order['customer_id'];
    $order['restaurant_id'] = (int) $order['restaurant_id'];
    $order['subtotal'] = (float) $order['subtotal'];
    $order['tax_rate'] = (float) $order['tax_rate'];
    $order['tax_amount'] = (float) $order['tax_amount'];
    $order['delivery_fee'] = (float) $order['delivery_fee'];
    $order['discount_amount'] = (float) $order['discount_amount'];
    $order['grand_total'] = (float) $order['grand_total'];
    $order['estimated_prep_minutes'] = $order['estimated_prep_minutes'] !== null ? (int) $order['estimated_prep_minutes'] : null;
    $order['status_label'] = ORDER_STATUS_LABELS[$order['status']] ?? $order['status'];

    foreach ($items as &$item) {
        $item['id'] = (int) $item['id'];
        $item['menu_item_id'] = (int) $item['menu_item_id'];
        $item['quantity'] = (int) $item['quantity'];
        $item['unit_price'] = (float) $item['unit_price'];
        $item['subtotal'] = (float) $item['subtotal'];
        // Display image prefers live menu image if available, otherwise historical snapshot
        $item['display_image'] = $item['current_menu_image'] ?: $item['item_image'];
    }
    unset($item);

    $order['items'] = $items;
    $order['status_history'] = $history;
    $order['payment'] = $payment;
    $order['invoice'] = $invoice;

    return $order;
}

function is_order_invoice_eligible(array $order): bool
{
    $status = strtolower(trim((string) ($order['status'] ?? '')));
    $paymentStatus = strtolower(trim((string) ($order['payment_status'] ?? '')));
    return $status !== 'cancelled' && $paymentStatus !== 'failed';
}

function generate_or_fetch_invoice(PDO $pdo, int $orderId, int $actorUserId, string $actorRole): ?array
{
    $order = fetch_order_detail($pdo, $orderId);
    if (!$order) {
        return null;
    }

    if ($order['invoice']) {
        // Keep status badges synced without altering historical prices or totals
        $sync = $pdo->prepare(
            'UPDATE invoices SET payment_status = :payment_status, order_status = :order_status WHERE id = :id'
        );
        $sync->execute([
            ':payment_status' => $order['payment_status'],
            ':order_status' => $order['status'],
            ':id' => $order['invoice']['id'],
        ]);
        $order = fetch_order_detail($pdo, $orderId);
        return [
            'invoice' => $order['invoice'],
            'order' => $order,
            'created_now' => false,
        ];
    }

    if (!is_order_invoice_eligible($order)) {
        return ['error' => 'Invoices are not available for cancelled or failed orders.'];
    }

    $kitchenAddrParts = array_filter([
        $order['kitchen_address_line1'],
        $order['kitchen_address_line2'],
        $order['kitchen_city'] . ', ' . $order['kitchen_state'] . ' - ' . $order['kitchen_postal_code'],
    ]);
    $kitchenAddress = implode(', ', $kitchenAddrParts);
    $invoiceNumber = sprintf('INV-%s-%d', date('Y'), 10000 + $orderId);

    $insert = $pdo->prepare(
        'INSERT INTO invoices (
            invoice_number, order_id, kitchen_name, kitchen_address, kitchen_contact, kitchen_gst,
            customer_name, customer_phone, delivery_address,
            subtotal, tax_rate, tax_amount, delivery_fee, discount_amount, grand_total,
            payment_status, order_status, issued_at, generated_by
        ) VALUES (
            :invoice_number, :order_id, :kitchen_name, :kitchen_address, :kitchen_contact, :kitchen_gst,
            :customer_name, :customer_phone, :delivery_address,
            :subtotal, :tax_rate, :tax_amount, :delivery_fee, :discount_amount, :grand_total,
            :payment_status, :order_status, NOW(), :generated_by
        )'
    );

    try {
        $insert->execute([
            ':invoice_number' => $invoiceNumber,
            ':order_id' => $orderId,
            ':kitchen_name' => $order['kitchen_name'],
            ':kitchen_address' => $kitchenAddress,
            ':kitchen_contact' => $order['kitchen_phone'],
            ':kitchen_gst' => $order['kitchen_gst'],
            ':customer_name' => $order['customer_name'],
            ':customer_phone' => $order['customer_phone'],
            ':delivery_address' => $order['delivery_address'],
            ':subtotal' => $order['subtotal'],
            ':tax_rate' => $order['tax_rate'],
            ':tax_amount' => $order['tax_amount'],
            ':delivery_fee' => $order['delivery_fee'],
            ':discount_amount' => $order['discount_amount'],
            ':grand_total' => $order['grand_total'],
            ':payment_status' => $order['payment_status'],
            ':order_status' => $order['status'],
            ':generated_by' => $actorUserId,
        ]);
    } catch (PDOException $e) {
        if ((string) $e->getCode() === '23000') {
            $existingOrder = fetch_order_detail($pdo, $orderId);
            if ($existingOrder && $existingOrder['invoice']) {
                return [
                    'invoice' => $existingOrder['invoice'],
                    'order' => $existingOrder,
                    'created_now' => false,
                ];
            }
        }
        throw $e;
    }

    $invoiceId = (int) $pdo->lastInsertId();
    record_audit_log($pdo, $actorUserId, $actorRole, 'invoice.generated', 'invoice', $invoiceId, null, [
        'invoice_number' => $invoiceNumber,
        'order_id' => $orderId,
        'grand_total' => $order['grand_total'],
    ]);

    $updatedOrder = fetch_order_detail($pdo, $orderId);
    return [
        'invoice' => $updatedOrder['invoice'],
        'order' => $updatedOrder,
        'created_now' => true,
    ];
}
