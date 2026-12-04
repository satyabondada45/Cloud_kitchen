<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';
require_once __DIR__ . '/../../helpers/audit.php';

register_api_exception_handler();
require_method('POST');

$input = read_json_body();
$email = strtolower(clean_text($input['email'] ?? '', 160));
$password = (string) ($input['password'] ?? '');

if (!is_valid_email($email) || $password === '') {
    json_error('Please provide a valid email and password.', 422);
}

$pdo = Database::getConnection();
$stmt = $pdo->prepare(
    "SELECT u.id, u.name, u.email, u.phone, u.password_hash,
            LOWER(TRIM(COALESCE(NULLIF(r.slug, ''), u.role))) AS role,
            u.status,
            rp.id AS restaurant_id, rp.kitchen_name
     FROM users u
     LEFT JOIN roles r ON r.id = u.role_id
     LEFT JOIN restaurant_profiles rp ON rp.user_id = u.id
     WHERE u.email = :email
     LIMIT 1"
);
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    json_error('Invalid email or password.', 401);
}

if ($user['status'] !== 'active') {
    json_error('Your account is currently ' . $user['status'] . '. Please contact the administrator.', 403);
}

$ttl = (int) env_val('JWT_TTL_SECONDS', '86400');
$jti = bin2hex(random_bytes(32));
$csrfToken = bin2hex(random_bytes(32));
$expiresAt = date('Y-m-d H:i:s', time() + $ttl);

$tokenStmt = $pdo->prepare(
    'INSERT INTO auth_tokens (user_id, token_id, csrf_token, user_agent, ip_address, expires_at)
     VALUES (:user_id, :token_id, :csrf_token, :user_agent, :ip_address, :expires_at)'
);
$tokenStmt->execute([
    ':user_id' => (int) $user['id'],
    ':token_id' => $jti,
    ':csrf_token' => $csrfToken,
    ':user_agent' => substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250),
    ':ip_address' => get_client_ip(),
    ':expires_at' => $expiresAt,
]);

$pdo->prepare('UPDATE users SET last_login_at = NOW() WHERE id = :id')->execute([':id' => (int) $user['id']]);

$jwt = jwt_encode([
    'sub' => (int) $user['id'],
    'role' => $user['role'],
    'jti' => $jti,
], $ttl);

set_auth_cookie($jwt, $ttl);
record_audit_log($pdo, (int) $user['id'], $user['role'], 'auth.login', 'user', (int) $user['id']);

json_success([
    'user' => [
        'id' => (int) $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'role' => $user['role'],
        'status' => $user['status'],
        'restaurant_id' => $user['restaurant_id'] !== null ? (int) $user['restaurant_id'] : null,
        'kitchen_name' => $user['kitchen_name'],
    ],
    'token' => $jwt,
    'csrf_token' => $csrfToken,
    'expires_at' => $expiresAt,
], 'Logged in successfully');
