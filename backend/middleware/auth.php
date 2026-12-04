<?php
/**
 * Authentication Middleware
 * Validates JWT (from HttpOnly cookie or Authorization Bearer header),
 * verifies server-side session token revocation, checks user account status,
 * and enforces CSRF header verification on cookie-authenticated mutations.
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/security.php';

function extract_bearer_or_cookie_token(): array
{
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($authHeader === '' && function_exists('apache_request_headers')) {
        $reqHeaders = apache_request_headers();
        foreach ($reqHeaders as $k => $v) {
            if (strcasecmp((string) $k, 'Authorization') === 0) {
                $authHeader = (string) $v;
                break;
            }
        }
    }
    if (preg_match('/^\s*Bearer\s+(.+)\s*$/i', $authHeader, $matches)) {
        return ['token' => trim($matches[1]), 'source' => 'bearer'];
    }
    if (!empty($_COOKIE['ck_auth_token'])) {
        return ['token' => (string) $_COOKIE['ck_auth_token'], 'source' => 'cookie'];
    }
    return ['token' => null, 'source' => null];
}

function authenticate_request(?PDO $pdo = null, bool $required = true): ?array
{
    $extracted = extract_bearer_or_cookie_token();
    $token = $extracted['token'];
    $source = $extracted['source'];

    if (!$token) {
        if ($required) {
            json_error('Unauthorized. Please login to continue.', 401);
        }
        return null;
    }

    $payload = jwt_decode($token);
    if (!$payload || empty($payload['sub']) || empty($payload['jti'])) {
        if ($required) {
            clear_auth_cookie();
            json_error('Session expired or invalid. Please login again.', 401);
        }
        return null;
    }

    $db = $pdo ?? Database::getConnection();

    $stmt = $db->prepare(
        "SELECT u.id, u.name, u.email, u.phone,
                LOWER(TRIM(COALESCE(NULLIF(r.slug, ''), u.role))) AS role,
                u.status,
                at.id AS auth_token_row_id, at.token_id, at.csrf_token, at.expires_at, at.revoked_at,
                rp.id AS restaurant_id, rp.kitchen_name
         FROM auth_tokens at
         INNER JOIN users u ON u.id = at.user_id
         LEFT JOIN roles r ON r.id = u.role_id
         LEFT JOIN restaurant_profiles rp ON rp.user_id = u.id
         WHERE at.token_id = :jti AND at.user_id = :uid
         LIMIT 1"
    );
    $stmt->execute([
        ':jti' => (string) $payload['jti'],
        ':uid' => (int) $payload['sub'],
    ]);
    $row = $stmt->fetch();

    if (!$row || $row['revoked_at'] !== null || strtotime($row['expires_at']) <= time()) {
        if ($required) {
            clear_auth_cookie();
            json_error('Session has expired or been logged out.', 401);
        }
        return null;
    }

    if ($row['status'] !== 'active') {
        if ($required) {
            clear_auth_cookie();
            json_error('Your account is currently ' . $row['status'] . '. Please contact support.', 403);
        }
        return null;
    }

    // Enforce CSRF check on state-changing requests authenticated via cookie
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if ($source === 'cookie' && in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        $csrfHeader = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if ($csrfHeader === '' || !hash_equals((string) $row['csrf_token'], (string) $csrfHeader)) {
            json_error('Invalid or missing CSRF security token.', 403);
        }
    }

    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'email' => $row['email'],
        'phone' => $row['phone'],
        'role' => $row['role'],
        'status' => $row['status'],
        'restaurant_id' => $row['restaurant_id'] !== null ? (int) $row['restaurant_id'] : null,
        'kitchen_name' => $row['kitchen_name'],
        'jti' => $row['token_id'],
        'csrf_token' => $row['csrf_token'],
        'token' => $token,
    ];
}
