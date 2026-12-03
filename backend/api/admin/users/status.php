<?php
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/security.php';
require_once __DIR__ . '/../../../helpers/audit.php';
require_once __DIR__ . '/../../../middleware/rbac.php';

register_api_exception_handler();
require_method('POST');

$pdo = Database::getConnection();
$admin = require_roles(['admin'], $pdo);

$input = read_json_body();
$targetUserId = (int) ($input['user_id'] ?? 0);
$newStatus = strtolower(clean_text($input['status'] ?? '', 20));

if ($targetUserId <= 0 || !in_array($newStatus, ['active', 'inactive', 'suspended'], true)) {
    json_error('Valid user_id and status (active, inactive, suspended) are required.', 422);
}
if ($targetUserId === $admin['id']) {
    json_error('You cannot change your own active administrator status.', 409);
}

$stmt = $pdo->prepare('SELECT id, role, status FROM users WHERE id = :id LIMIT 1');
$stmt->execute([':id' => $targetUserId]);
$target = $stmt->fetch();
if (!$target) {
    json_error('User not found.', 404);
}

$pdo->prepare('UPDATE users SET status = :st WHERE id = :id')
    ->execute([':st' => $newStatus, ':id' => $targetUserId]);

if ($newStatus !== 'active') {
    $pdo->prepare('UPDATE auth_tokens SET revoked_at = NOW() WHERE user_id = :uid AND revoked_at IS NULL')
        ->execute([':uid' => $targetUserId]);
}

record_audit_log($pdo, $admin['id'], 'admin', 'user.status_updated', 'user', $targetUserId, [
    'status' => $target['status'],
], [
    'status' => $newStatus,
]);

json_success(['user_id' => $targetUserId, 'status' => $newStatus], 'Account status updated');
