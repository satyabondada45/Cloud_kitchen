<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/security.php';
require_once __DIR__ . '/../../../helpers/audit.php';
require_once __DIR__ . '/../../../helpers/order_helpers.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('POST');

$pdo = Database::getConnection();
$user = require_roles(['customer'], $pdo);

$input = read_json_body();
$restaurantId = isset($input['restaurant_id']) ? (int) $input['restaurant_id'] : 0;
$addressId = isset($input['address_id']) && (int) $input['address_id'] > 0 ? (int) $input['address_id'] : null;
$paymentMethod = strtolower(clean_text($input['payment_method'] ?? 'cod', 20));
$promoCode = clean_text($input['promo_code'] ?? '', 40);
$specialInstructions = clean_text($input['special_instructions'] ?? '', 500);

if (!in_array($paymentMethod, ['cod', 'upi', 'card', 'netbanking'], true)) {
    json_error('Invalid payment method selected.', 422);
}

// Resolve delivery address (saved address owned by customer OR validated manual payload)
$customerName = clean_text($input['customer_name'] ?? $user['name'], 120);
$customerPhone = clean_text($input['customer_phone'] ?? $user['phone'], 30);
$deliveryAddress = '';

if ($addressId !== null) {
    $addrStmt = $pdo->prepare('SELECT * FROM customer_addresses WHERE id = :id AND user_id = :uid LIMIT 1');
    $addrStmt->execute([':id' => $addressId, ':uid' => $user['id']]);
    $addr = $addrStmt->fetch();
    if (!$addr) {
        json_error('Selected delivery address not found.', 404);
    }
    $customerName = $addr['recipient_name'];
    $customerPhone = $addr['recipient_phone'];
    $parts = array_filter([
        $addr['address_line1'],
        $addr['address_line2'],
        $addr['landmark'] ? ('Near ' . $addr['landmark']) : null,
        $addr['city'],
        $addr['state'] . ' - ' . $addr['postal_code'],
    ]);
    $deliveryAddress = implode(', ', $parts);
} else {
    $line1 = clean_text($input['address_line1'] ?? '', 255);
    $line2 = clean_text($input['address_line2'] ?? '', 255);
    $landmark = clean_text($input['landmark'] ?? '', 150);
    $city = clean_text($input['city'] ?? '', 100);
    $state = clean_text($input['state'] ?? '', 100);
    $postal = clean_text($input['postal_code'] ?? '', 20);

    if ($line1 === '' || $city === '' || $state === '' || $postal === '' || !is_valid_phone($customerPhone)) {
        json_error('Please select a saved delivery address or complete all address fields.', 422);
    }

    $parts = array_filter([
        $line1,
        $line2,
        $landmark ? ('Near ' . $landmark) : null,
        $city,
        $state . ' - ' . $postal,
    ]);
    $deliveryAddress = implode(', ', $parts);
}

// Validate target restaurant outlet (defaults to first active accepting kitchen)
if ($restaurantId > 0) {
    $restStmt = $pdo->prepare(
        "SELECT rp.id, rp.kitchen_name, rp.is_accepting_orders
         FROM restaurant_profiles rp
         INNER JOIN users u ON u.id = rp.user_id
         WHERE rp.id = :rid AND u.status = 'active'
         LIMIT 1"
    );
    $restStmt->execute([':rid' => $restaurantId]);
} else {
    $restStmt = $pdo->query(
        "SELECT rp.id, rp.kitchen_name, rp.is_accepting_orders
         FROM restaurant_profiles rp
         INNER JOIN users u ON u.id = rp.user_id
         WHERE u.status = 'active' AND rp.is_accepting_orders = 1
         ORDER BY rp.id ASC
         LIMIT 1"
    );
}
$restaurant = $restStmt->fetch();
if (!$restaurant) {
    json_error('No active cloud kitchen outlet is currently available.', 409);
}
if ((int) $restaurant['is_accepting_orders'] !== 1) {
    json_error($restaurant['kitchen_name'] . ' is currently paused and not accepting orders.', 409);
}

// Load authoritative cart items directly from MySQL (never trust frontend prices/totals)
$cartStmt = $pdo->prepare(
    'SELECT ci.menu_item_id, ci.quantity,
            mi.name, mi.price, mi.image_path, mi.dietary_type, mi.is_available, mi.is_active,
            c.is_active AS category_active
     FROM cart_items ci
     INNER JOIN menu_items mi ON mi.id = ci.menu_item_id
     INNER JOIN categories c ON c.id = mi.category_id
     WHERE ci.user_id = :uid'
);
$cartStmt->execute([':uid' => $user['id']]);
$cartRows = $cartStmt->fetchAll();

if ($cartRows === []) {
    json_error('Your cart is empty. Please add items before checking out.', 422);
}

$validatedItems = [];
$subtotal = 0.00;

foreach ($cartRows as $row) {
    $qty = (int) $row['quantity'];
    if ($qty < 1 || $qty > 50) {
        json_error('Invalid quantity for ' . $row['name'] . '.', 422);
    }
    if ((int) $row['is_active'] !== 1 || (int) $row['category_active'] !== 1 || (int) $row['is_available'] !== 1) {
        json_error($row['name'] . ' is currently unavailable. Please remove it from your cart.', 409);
    }

    $unitPrice = (float) $row['price'];
    $lineSubtotal = round($unitPrice * $qty, 2);
    $subtotal += $lineSubtotal;

    $validatedItems[] = [
        'menu_item_id' => (int) $row['menu_item_id'],
        'item_name' => $row['name'],
        'item_image' => $row['image_path'],
        'dietary_type' => $row['dietary_type'],
        'quantity' => $qty,
        'unit_price' => $unitPrice,
        'subtotal' => $lineSubtotal,
    ];
}

$pricing = calculate_order_pricing($subtotal, $promoCode);

$pdo->beginTransaction();
try {
    // Optionally save new address if customer asked
    if ($addressId === null && !empty($input['save_address'])) {
        $saveAddr = $pdo->prepare(
            'INSERT INTO customer_addresses (user_id, label, recipient_name, recipient_phone, address_line1, address_line2, landmark, city, state, postal_code, is_default)
             VALUES (:uid, :label, :rname, :rphone, :l1, :l2, :landmark, :city, :state, :postal, 0)'
        );
        $saveAddr->execute([
            ':uid' => $user['id'],
            ':label' => clean_text($input['address_label'] ?? 'Other', 50) ?: 'Other',
            ':rname' => $customerName,
            ':rphone' => $customerPhone,
            ':l1' => clean_text($input['address_line1'] ?? '', 255),
            ':l2' => clean_text($input['address_line2'] ?? '', 255) ?: null,
            ':landmark' => clean_text($input['landmark'] ?? '', 150) ?: null,
            ':city' => clean_text($input['city'] ?? '', 100),
            ':state' => clean_text($input['state'] ?? '', 100),
            ':postal' => clean_text($input['postal_code'] ?? '', 20),
        ]);
        $addressId = (int) $pdo->lastInsertId();
    }

    $tempOrderNumber = 'TMP-' . bin2hex(random_bytes(8));
    $orderInsert = $pdo->prepare(
        "INSERT INTO orders (
            order_number, customer_id, restaurant_id, address_id,
            customer_name, customer_phone, delivery_address, special_instructions,
            subtotal, tax_rate, tax_amount, delivery_fee, discount_amount, grand_total,
            payment_method, payment_status, status, order_date, order_time
        ) VALUES (
            :order_number, :customer_id, :restaurant_id, :address_id,
            :customer_name, :customer_phone, :delivery_address, :special_instructions,
            :subtotal, :tax_rate, :tax_amount, :delivery_fee, :discount_amount, :grand_total,
            :payment_method, 'pending', 'order_placed', CURDATE(), CURTIME()
        )"
    );
    $orderInsert->execute([
        ':order_number' => $tempOrderNumber,
        ':customer_id' => $user['id'],
        ':restaurant_id' => (int) $restaurant['id'],
        ':address_id' => $addressId,
        ':customer_name' => $customerName,
        ':customer_phone' => $customerPhone,
        ':delivery_address' => $deliveryAddress,
        ':special_instructions' => $specialInstructions ?: null,
        ':subtotal' => $pricing['subtotal'],
        ':tax_rate' => $pricing['tax_rate'],
        ':tax_amount' => $pricing['tax_amount'],
        ':delivery_fee' => $pricing['delivery_fee'],
        ':discount_amount' => $pricing['discount_amount'],
        ':grand_total' => $pricing['grand_total'],
        ':payment_method' => $paymentMethod,
    ]);

    $orderId = (int) $pdo->lastInsertId();
    $orderNumber = 'ORD' . (10000 + $orderId);
    $pdo->prepare('UPDATE orders SET order_number = :num WHERE id = :id')
        ->execute([':num' => $orderNumber, ':id' => $orderId]);

    $itemInsert = $pdo->prepare(
        'INSERT INTO order_items (order_id, menu_item_id, item_name, item_image, dietary_type, quantity, unit_price, subtotal)
         VALUES (:order_id, :menu_item_id, :item_name, :item_image, :dietary_type, :quantity, :unit_price, :subtotal)'
    );
    foreach ($validatedItems as $vi) {
        $itemInsert->execute([
            ':order_id' => $orderId,
            ':menu_item_id' => $vi['menu_item_id'],
            ':item_name' => $vi['item_name'],
            ':item_image' => $vi['item_image'],
            ':dietary_type' => $vi['dietary_type'],
            ':quantity' => $vi['quantity'],
            ':unit_price' => $vi['unit_price'],
            ':subtotal' => $vi['subtotal'],
        ]);
    }

    $histInsert = $pdo->prepare(
        "INSERT INTO order_status_history (order_id, previous_status, new_status, changed_by, changed_by_role, note)
         VALUES (:oid, NULL, 'order_placed', :uid, 'customer', :note)"
    );
    $histInsert->execute([
        ':oid' => $orderId,
        ':uid' => $user['id'],
        ':note' => 'Order placed via ' . strtoupper($paymentMethod),
    ]);

    // Payment remains 'pending' until verified on backend or collected on delivery
    $payInsert = $pdo->prepare(
        "INSERT INTO payments (order_id, payment_method, transaction_id, amount, status, gateway_response)
         VALUES (:oid, :pm, :txn, :amt, 'pending', :resp)"
    );
    $payInsert->execute([
        ':oid' => $orderId,
        ':pm' => $paymentMethod,
        ':txn' => $paymentMethod === 'cod' ? null : ('INIT-' . $orderNumber . '-' . strtoupper(bin2hex(random_bytes(3)))),
        ':amt' => $pricing['grand_total'],
        ':resp' => $paymentMethod === 'cod' ? 'Cash on delivery pending collection' : 'Payment initiated; awaiting verification',
    ]);

    // Clear customer cart
    $pdo->prepare('DELETE FROM cart_items WHERE user_id = :uid')->execute([':uid' => $user['id']]);

    record_audit_log($pdo, $user['id'], 'customer', 'order.created', 'order', $orderId, null, [
        'order_number' => $orderNumber,
        'grand_total' => $pricing['grand_total'],
        'restaurant_id' => (int) $restaurant['id'],
    ]);

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $e;
}

$createdOrder = fetch_order_detail($pdo, $orderId);
json_success(['order' => $createdOrder], 'Order created successfully', 201);
