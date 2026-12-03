<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';

register_api_exception_handler();
require_method('POST');

$input = read_json_body();
$email = strtolower(clean_text($input['email'] ?? '', 160));
$token = trim((string) ($input['token'] ?? ''));
$password = (string) ($input['password'] ?? '');
$confirmPassword = (string) ($input['confirm_password'] ?? '');

if (!is_valid_email($email) || $token === '' || strlen($password) < 8 || $password !== $confirmPassword) {
    json_error('Invalid reset request or passwords do not match (min 8 characters).', 422);
}

$pdo = Database::getConnection();
$stmt = $pdo->prepare(
    'SELECT id, reset_token_hash, reset_token_expires_at FROM users WHERE email = :email LIMIT 1'
);
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

$providedHash = hash('sha256', $token);
if (
    !$user ||
    empty($user['reset_token_hash']) ||
    !hash_equals((string) $user['reset_token_hash'], $providedHash) ||
    strtotime((string) $user['reset_token_expires_at']) <= time()
) {
    json_error('Invalid or expired password reset token.', 400);
}

$newHash = password_hash($password, PASSWORD_BCRYPT);
$pdo->prepare(
    'UPDATE users SET password_hash = :ph, reset_token_hash = NULL, reset_token_expires_at = NULL WHERE id = :id'
)->execute([
    ':ph' => $newHash,
    ':id' => (int) $user['id'],
]);

// Revoke all active sessions on password reset
$pdo->prepare('UPDATE auth_tokens SET revoked_at = NOW() WHERE user_id = :uid AND revoked_at IS NULL')
    ->execute([':uid' => (int) $user['id']]);

json_success([], 'Password updated successfully. You may now login.');
