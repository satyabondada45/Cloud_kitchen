<?php
/**
 * Role-Based Access Control (RBAC) Middleware
 */

require_once __DIR__ . '/auth.php';

function require_roles(array $allowedRoles, ?PDO $pdo = null): array
{
    $user = authenticate_request($pdo, true);
    $userRole = strtolower(trim((string) ($user['role'] ?? '')));
    $normalizedAllowed = array_map(
        static fn($r): string => strtolower(trim((string) $r)),
        $allowedRoles
    );

    if ($userRole === '' || !in_array($userRole, $normalizedAllowed, true)) {
        json_error('Forbidden: You do not have permission to perform this action.', 403);
    }
    return $user;
}
