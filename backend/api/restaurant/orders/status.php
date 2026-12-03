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
$user = require_roles(['restaurant'], $pdo);

$restaurantId = (int) ($user['restaurant_id'] ?? 0);
if ($restaurantId <= 0) {
    json_error('No cloud kitchen profile is linked to this account.', 403);
}

$input = read_json_body();
$orderId = (int) ($input['order_id'] ?? 0);
$action = strtolower(clean_text($input['action'] ?? 'transition', 30));
$newStatus = strtolower(clean_text($input['status'] ?? '', 40));
$prepMinutes = isset($input['estimated_prep_minutes']) && $input['estimated_prep_minutes'] !== ''
    ? (int) $input['estimated_prep_minutes']
    : null;
$note = clean_text($input['note'] ?? '', 255);
$cancellationReason = clean_text($input['cancellation_reason'] ?? '', 255);
$markPaid = !empty($input['mark_paid']);

if ($orderId <= 0) {
    json_error('Valid order_id is required.', 422);
}

$stmt = $pdo->prepare('SELECT * FROM orders WHERE id = :id LIMIT 1');
$stmt->execute([':id' => $orderId]);
$order = $stmt->fetch();

if (!$order) {
    json_error('Order not found.', 404);
}
if ((int) $order['restaurant_id'] !== $restaurantId) {
    json_error('Forbidden: You cannot modify orders from another kitchen outlet.', 403);
}

$currentStatus = $order['status'];

// Action 1: Update estimated preparation time without changing status
if ($action === 'set_prep_time') {
    if (!in_array($currentStatus, ['accepted', 'started_preparing'], true)) {
        json_error('Estimated preparation time can only be adjusted when order is Accepted or Preparing.', 409);
    }
    if ($prepMinutes === null || $prepMinutes < 1 || $prepMinutes > 180) {
        json_error('Estimated preparation time must be between 1 and 180 minutes.', 422);
    }

    $pdo->beginTransaction();
    $upd = $pdo->prepare(
        'UPDATE orders
         SET estimated_prep_minutes = :mins,
             estimated_ready_at = DATE_ADD(COALESCE(accepted_at, NOW()), INTERVAL :mins_calc MINUTE)
         WHERE id = :id'
    );
    $upd->execute([
        ':mins' => $prepMinutes,
        ':mins_calc' => $prepMinutes,
        ':id' => $orderId,
    ]);

    $pdo->prepare(
        'INSERT INTO order_status_history (order_id, previous_status, new_status, changed_by, changed_by_role, note)
         VALUES (:oid, :prev, :next, :uid, :role, :note)'
    )->execute([
        ':oid' => $orderId,
        ':prev' => $currentStatus,
        ':next' => $currentStatus,
        ':uid' => $user['id'],
        ':role' => 'restaurant',
        ':note' => 'Updated estimated preparation time to ' . $prepMinutes . ' minutes',
    ]);

    record_audit_log($pdo, $user['id'], 'restaurant', 'order.prep_time_updated', 'order', $orderId, [
        'estimated_prep_minutes' => $order['estimated_prep_minutes'],
    ], [
        'estimated_prep_minutes' => $prepMinutes,
    ]);

    $pdo->commit();
    json_success(['order' => fetch_order_detail($pdo, $orderId)], 'Estimated preparation time updated');
}

// Action 2: Confirm payment settlement (e.g. COD collected or payment verified)
if ($action === 'mark_paid') {
    if ($order['status'] === 'cancelled') {
        json_error('Cannot mark a cancelled order as paid.', 409);
    }
    $pdo->beginTransaction();
    $pdo->prepare("UPDATE orders SET payment_status = 'paid' WHERE id = :id")->execute([':id' => $orderId]);
    $pdo->prepare(
        "UPDATE payments SET status = 'paid', paid_at = NOW(), gateway_response = 'Confirmed by kitchen billing' WHERE order_id = :id"
    )->execute([':id' => $orderId]);
    $pdo->prepare("UPDATE invoices SET payment_status = 'paid' WHERE order_id = :id")->execute([':id' => $orderId]);

    record_audit_log($pdo, $user['id'], 'restaurant', 'order.payment_marked_paid', 'order', $orderId, [
        'payment_status' => $order['payment_status'],
    ], [
        'payment_status' => 'paid',
    ]);
    $pdo->commit();
    json_success(['order' => fetch_order_detail($pdo, $orderId)], 'Payment marked as paid');
}

// Action 3: Lifecycle status transition
$allowedNext = ORDER_TRANSITIONS[$currentStatus] ?? [];
if (!in_array($newStatus, $allowedNext, true)) {
    json_error(
        sprintf('Invalid status transition from %s to %s.', $currentStatus, $newStatus ?: 'empty'),
        409
    );
}

if ($prepMinutes !== null && ($prepMinutes < 1 || $prepMinutes > 180)) {
    json_error('Estimated preparation time must be between 1 and 180 minutes.', 422);
}

$pdo->beginTransaction();
try {
    $setClauses = ['status = :new_status'];
    $params = [
        ':new_status' => $newStatus,
        ':id' => $orderId,
    ];

    if (isset(ORDER_TIMESTAMP_COLUMNS[$newStatus])) {
        $col = ORDER_TIMESTAMP_COLUMNS[$newStatus];
        $setClauses[] = "{$col} = COALESCE({$col}, NOW())";
    }

    // If accepting directly from order_placed, also populate received_at if null
    if ($newStatus === 'accepted' && $order['received_at'] === null) {
        $setClauses[] = 'received_at = COALESCE(received_at, NOW())';
    }

    if ($prepMinutes !== null) {
        $setClauses[] = 'estimated_prep_minutes = :mins';
        $params[':mins'] = $prepMinutes;
        if ($newStatus === 'accepted') {
            $setClauses[] = 'estimated_ready_at = DATE_ADD(NOW(), INTERVAL :mins_calc MINUTE)';
        } else {
            $setClauses[] = 'estimated_ready_at = DATE_ADD(COALESCE(accepted_at, NOW()), INTERVAL :mins_calc MINUTE)';
        }
        $params[':mins_calc'] = $prepMinutes;
    }

    if ($newStatus === 'cancelled') {
        $setClauses[] = 'cancellation_reason = :reason';
        $setClauses[] = 'cancelled_by = :cby';
        $params[':reason'] = $cancellationReason ?: ($note ?: 'Cancelled by kitchen');
        $params[':cby'] = $user['id'];
    }

    if ($newStatus === 'delivered' && $markPaid) {
        $setClauses[] = "payment_status = 'paid'";
    }

    $sql = 'UPDATE orders SET ' . implode(', ', $setClauses) . ' WHERE id = :id';
    $pdo->prepare($sql)->execute($params);

    if ($newStatus === 'delivered' && $markPaid) {
        $pdo->prepare("UPDATE payments SET status = 'paid', paid_at = COALESCE(paid_at, NOW()) WHERE order_id = :oid")
            ->execute([':oid' => $orderId]);
    }

    $historyNote = $note;
    if ($historyNote === '' && $prepMinutes !== null) {
        $historyNote = 'Estimated preparation time: ' . $prepMinutes . ' minutes';
    } elseif ($historyNote === '' && $newStatus === 'cancelled') {
        $historyNote = $cancellationReason ?: 'Order cancelled by kitchen';
    } elseif ($historyNote === '') {
        $historyNote = 'Status updated to ' . (ORDER_STATUS_LABELS[$newStatus] ?? $newStatus);
    }

    $pdo->prepare(
        'INSERT INTO order_status_history (order_id, previous_status, new_status, changed_by, changed_by_role, note)
         VALUES (:oid, :prev, :next, :uid, :role, :note)'
    )->execute([
        ':oid' => $orderId,
        ':prev' => $currentStatus,
        ':next' => $newStatus,
        ':uid' => $user['id'],
        ':role' => 'restaurant',
        ':note' => $historyNote,
    ]);

    record_audit_log($pdo, $user['id'], 'restaurant', 'order.' . $newStatus, 'order', $orderId, [
        'status' => $currentStatus,
        'estimated_prep_minutes' => $order['estimated_prep_minutes'],
    ], [
        'status' => $newStatus,
        'estimated_prep_minutes' => $prepMinutes ?? $order['estimated_prep_minutes'],
    ]);

    // Auto-generate or sync invoice once delivered
    if ($newStatus === 'delivered') {
        generate_or_fetch_invoice($pdo, $orderId, $user['id'], 'restaurant');
    } else {
        $pdo->prepare('UPDATE invoices SET order_status = :st WHERE order_id = :oid')
            ->execute([':st' => $newStatus, ':oid' => $orderId]);
    }

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $e;
}

json_success([
    'order' => fetch_order_detail($pdo, $orderId),
], 'Order status updated to ' . (ORDER_STATUS_LABELS[$newStatus] ?? $newStatus));
