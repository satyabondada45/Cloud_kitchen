<?php
/**
 * Standardized JSON API Response, Error Logging & Request Helpers
 */

require_once __DIR__ . '/../config/env.php';

function send_security_headers(): void
{
    $allowedOrigin = env_val('FRONTEND_URL', 'http://localhost:5173');
    $requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';

    $allowedOrigins = array_filter(array_map('trim', explode(',', $allowedOrigin)));
    if ($requestOrigin !== '' && in_array($requestOrigin, $allowedOrigins, true)) {
        header("Access-Control-Allow-Origin: {$requestOrigin}");
        header('Vary: Origin');
        header('Access-Control-Allow-Credentials: true');
    }

    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Content-Type: application/json; charset=utf-8');
}

function handle_preflight(): void
{
    send_security_headers();
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function require_method(string|array $allowed): string
{
    handle_preflight();
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    $allowedList = array_map('strtoupper', (array) $allowed);

    if (!in_array($method, $allowedList, true)) {
        json_error('Method not allowed', 405);
    }
    return $method;
}

function json_success($data = [], string $message = 'OK', int $statusCode = 200): never
{
    send_security_headers();
    http_response_code($statusCode);
    echo json_encode([
        'success' => true,
        'message' => $message,
        'data' => $data,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_error(string $message = 'Request failed', int $statusCode = 400, ?array $errors = null): never
{
    send_security_headers();
    http_response_code($statusCode);
    $payload = [
        'success' => false,
        'message' => $message,
    ];
    if ($errors !== null && $errors !== []) {
        $payload['errors'] = $errors;
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST ?: [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        json_error('Invalid JSON request payload', 400);
    }
    return $decoded;
}

function register_api_exception_handler(string $fallbackMessage = 'Unable to process your request.'): void
{
    set_exception_handler(function (Throwable $e) use ($fallbackMessage): void {
        error_log($e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
        app_log('ERROR', $e->getMessage(), [
            'file' => $e->getFile(),
            'line' => $e->getLine(),
        ]);

        $msg = $e instanceof RuntimeException && $e->getMessage() === 'Database connection failed.'
            ? 'Database connection failed.'
            : $fallbackMessage;

        json_error($msg, 500);
    });
}
