<?php
/**
 * Environment & Path Configuration Loader
 */

if (defined('CK_ENV_LOADED')) {
    return;
}
define('CK_ENV_LOADED', true);

define('CK_ROOT_DIR', realpath(__DIR__ . '/../../') ?: dirname(__DIR__, 2));
define('CK_BACKEND_DIR', CK_ROOT_DIR . DIRECTORY_SEPARATOR . 'backend');
define('CK_UPLOAD_MENU_DIR', CK_ROOT_DIR . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'menu');
define('CK_UPLOAD_INVOICES_DIR', CK_ROOT_DIR . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'invoices');
define('CK_LOG_FILE', CK_BACKEND_DIR . DIRECTORY_SEPARATOR . 'logs' . DIRECTORY_SEPARATOR . 'app.log');

function load_env_file(string $path): void
{
    if (!is_file($path) || !is_readable($path)) {
        return;
    }

    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }

    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        $pos = strpos($trimmed, '=');
        if ($pos === false) {
            continue;
        }
        $key = trim(substr($trimmed, 0, $pos));
        $val = trim(substr($trimmed, $pos + 1));

        if (
            (str_starts_with($val, '"') && str_ends_with($val, '"')) ||
            (str_starts_with($val, "'") && str_ends_with($val, "'"))
        ) {
            $val = substr($val, 1, -1);
        }

        if ($key !== '' && getenv($key) === false && !array_key_exists($key, $_ENV)) {
            putenv($key . '=' . $val);
            $_ENV[$key] = $val;
        }
    }
}

load_env_file(CK_BACKEND_DIR . DIRECTORY_SEPARATOR . '.env');

function env_val(string $key, string $default = ''): string
{
    $val = $_ENV[$key] ?? getenv($key);
    return ($val === false || $val === null || $val === '') ? $default : (string) $val;
}

date_default_timezone_set(env_val('APP_TIMEZONE', 'Asia/Kolkata'));

function app_log(string $level, string $message, array $context = []): void
{
    $dir = dirname(CK_LOG_FILE);
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    $entry = sprintf(
        "[%s] [%s] %s %s\n",
        date('Y-m-d H:i:s'),
        strtoupper($level),
        $message,
        $context ? json_encode($context, JSON_UNESCAPED_SLASHES) : ''
    );
    @file_put_contents(CK_LOG_FILE, $entry, FILE_APPEND | LOCK_EX);
    error_log(sprintf('[cloud_kitchen][%s] %s', strtoupper($level), $message));
}
