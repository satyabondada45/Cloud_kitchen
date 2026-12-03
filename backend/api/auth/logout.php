<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';
require_once __DIR__ . '/../../middleware/auth.php';

register_api_exception_handler();
require_method('POST');

$pdo = Database::getConnection();
$user = authenticate_request($pdo, false);

if ($user && !empty($user['jti'])) {
    $stmt = $pdo->prepare('UPDATE auth_tokens SET revoked_at = NOW() WHERE token_id = :jti');
    $stmt->execute([':jti' => $user['jti']]);
}

clear_auth_cookie();
json_success([], 'Logged out successfully');
