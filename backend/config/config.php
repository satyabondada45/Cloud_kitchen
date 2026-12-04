<?php
/**
 * Central Application Configuration
 */

require_once __DIR__ . '/env.php';

return [
    'app_env' => env_val('APP_ENV', 'development'),
    'app_name' => env_val('APP_NAME', "Shoba's Home Food"),
    'app_tagline' => 'Homemade with Love, Served with Tradition.',
    'app_url' => env_val('APP_URL', 'http://localhost/cloud_kitchen'),
    'frontend_url' => env_val('FRONTEND_URL', 'http://localhost:5173'),
    'db' => [
        'host' => env_val('DB_HOST', '127.0.0.1'),
        'port' => env_val('DB_PORT', '3306'),
        'name' => env_val('DB_NAME', 'cloud_kitchen'),
        'user' => env_val('DB_USER', 'root'),
        'password' => env_val('DB_PASSWORD', env_val('DB_PASS', '3141')),
        'charset' => env_val('DB_CHARSET', 'utf8mb4'),
    ],
    'auth' => [
        'jwt_secret' => env_val('JWT_SECRET', 'dev_only_fallback_secret_please_set_env_jwt_secret_key'),
        'ttl_seconds' => (int) env_val('JWT_TTL_SECONDS', '86400'),
        'cookie_secure' => filter_var(env_val('COOKIE_SECURE', 'false'), FILTER_VALIDATE_BOOLEAN),
    ],
    'pricing' => [
        'tax_rate' => (float) env_val('DEFAULT_TAX_RATE', '5.00'),
        'delivery_fee' => (float) env_val('DEFAULT_DELIVERY_FEE', '40.00'),
        'free_delivery_threshold' => (float) env_val('FREE_DELIVERY_THRESHOLD', '499.00'),
    ],
];
