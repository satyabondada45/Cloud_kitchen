<?php
/**
 * Audit Logging Helper
 */

require_once __DIR__ . '/security.php';

function record_audit_log(
    PDO $pdo,
    ?int $userId,
    ?string $userRole,
    string $action,
    string $entityType,
    ?int $entityId = null,
    mixed $oldValue = null,
    mixed $newValue = null
): void {
    $stmt = $pdo->prepare(
        'INSERT INTO audit_logs (user_id, user_role, action, entity_type, entity_id, old_value, new_value, ip_address)
         VALUES (:user_id, :user_role, :action, :entity_type, :entity_id, :old_value, :new_value, :ip_address)'
    );

    $stmt->execute([
        ':user_id' => $userId,
        ':user_role' => $userRole,
        ':action' => $action,
        ':entity_type' => $entityType,
        ':entity_id' => $entityId,
        ':old_value' => $oldValue !== null ? json_encode($oldValue, JSON_UNESCAPED_UNICODE) : null,
        ':new_value' => $newValue !== null ? json_encode($newValue, JSON_UNESCAPED_UNICODE) : null,
        ':ip_address' => get_client_ip(),
    ]);
}
