<?php
/**
 * Cryptography, JWT, CSRF, and Input Validation Helpers
 */

require_once __DIR__ . '/../config/env.php';

function base64url_encode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode(string $data): string|false
{
    $remainder = strlen($data) % 4;
    if ($remainder !== 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/'), true);
}

function get_jwt_secret(): string
{
    return env_val('JWT_SECRET', 'dev_only_fallback_secret_please_set_env_jwt_secret_key');
}

function jwt_encode(array $payload, int $ttlSeconds = 86400): string
{
    $now = time();
    $header = ['alg' => 'HS256', 'typ' => 'JWT'];
    $payload['iat'] = $payload['iat'] ?? $now;
    $payload['exp'] = $payload['exp'] ?? ($now + $ttlSeconds);

    $segments = [
        base64url_encode((string) json_encode($header)),
        base64url_encode((string) json_encode($payload)),
    ];
    $signingInput = implode('.', $segments);
    $signature = hash_hmac('sha256', $signingInput, get_jwt_secret(), true);
    $segments[] = base64url_encode($signature);

    return implode('.', $segments);
}

function jwt_decode(string $token): ?array
{
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }

    [$headerB64, $payloadB64, $sigB64] = $parts;
    $headerRaw = base64url_decode($headerB64);
    $payloadRaw = base64url_decode($payloadB64);
    $sigRaw = base64url_decode($sigB64);

    if ($headerRaw === false || $payloadRaw === false || $sigRaw === false) {
        return null;
    }

    $header = json_decode($headerRaw, true);
    $payload = json_decode($payloadRaw, true);

    if (!is_array($header) || !is_array($payload) || ($header['alg'] ?? '') !== 'HS256') {
        return null;
    }

    $expectedSig = hash_hmac('sha256', "{$headerB64}.{$payloadB64}", get_jwt_secret(), true);
    if (!hash_equals($expectedSig, $sigRaw)) {
        return null;
    }

    if (!isset($payload['exp']) || (int) $payload['exp'] < time()) {
        return null;
    }

    return $payload;
}

function set_auth_cookie(string $token, int $ttlSeconds = 86400): void
{
    $isSecure = filter_var(env_val('COOKIE_SECURE', 'false'), FILTER_VALIDATE_BOOLEAN);
    setcookie('ck_auth_token', $token, [
        'expires' => time() + $ttlSeconds,
        'path' => '/',
        'httponly' => true,
        'secure' => $isSecure,
        'samesite' => 'Lax',
    ]);
}

function clear_auth_cookie(): void
{
    $isSecure = filter_var(env_val('COOKIE_SECURE', 'false'), FILTER_VALIDATE_BOOLEAN);
    setcookie('ck_auth_token', '', [
        'expires' => time() - 3600,
        'path' => '/',
        'httponly' => true,
        'secure' => $isSecure,
        'samesite' => 'Lax',
    ]);
}

function clean_text(?string $value, int $maxLength = 255): string
{
    $trimmed = trim((string) $value);
    $cleaned = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $trimmed) ?? '';
    return mb_substr($cleaned, 0, $maxLength);
}

function slugify(string $value): string
{
    $lower = mb_strtolower(trim($value));
    $slug = preg_replace('/[^a-z0-9]+/i', '-', $lower) ?? '';
    $slug = trim($slug, '-');
    return $slug !== '' ? $slug : ('item-' . bin2hex(random_bytes(3)));
}

function is_valid_email(string $email): bool
{
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function is_valid_phone(string $phone): bool
{
    return preg_match('/^[+\d\s\-()]{7,25}$/', $phone) === 1;
}

function get_client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
}
