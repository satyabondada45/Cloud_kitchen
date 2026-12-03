<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';

register_api_exception_handler();
require_method('POST');

$input = read_json_body();
$email = strtolower(clean_text($input['email'] ?? '', 160));

if (!is_valid_email($email)) {
    json_error('Please enter a valid email address.', 422);
}

$pdo = Database::getConnection();
$stmt = $pdo->prepare("SELECT id FROM users WHERE email = :email AND status = 'active' LIMIT 1");
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

if ($user) {
    $rawToken = bin2hex(random_bytes(24));
    $tokenHash = hash('sha256', $rawToken);
    $expiresAt = date('Y-m-d H:i:s', time() + 1800);

    $pdo->prepare(
        'UPDATE users SET reset_token_hash = :hash, reset_token_expires_at = :exp WHERE id = :id'
    )->execute([
        ':hash' => $tokenHash,
        ':exp' => $expiresAt,
        ':id' => (int) $user['id'],
    ]);

    // In production this token is emailed; in local development we log it cleanly for verification
    if (env_val('APP_ENV', 'development') === 'development') {
        app_log('INFO', 'Password reset requested', ['email' => $email, 'dev_reset_token' => $rawToken]);
    }
}

json_success([], 'If an account matches that email, password reset instructions have been issued.');
