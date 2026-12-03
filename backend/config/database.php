<?php
/**
 * Centralized MySQL PDO Connection (Single Source of Truth)
 * Exposes both Database::getConnection() and $pdo.
 */

require_once __DIR__ . '/env.php';

function classify_pdo_error(Throwable $e): string
{
    $msg = $e->getMessage();
    if (stripos($msg, 'could not find driver') !== false || stripos($msg, 'driver is missing') !== false) {
        return 'MySQL PDO driver is unavailable.';
    }
    if (stripos($msg, '[1045]') !== false || stripos($msg, 'Access denied') !== false) {
        return 'MySQL authentication failed.';
    }
    if (stripos($msg, '[1049]') !== false || stripos($msg, 'Unknown database') !== false) {
        return 'Requested MySQL database does not exist.';
    }
    if (
        stripos($msg, '[2002]') !== false ||
        stripos($msg, 'Connection refused') !== false ||
        stripos($msg, 'actively refused') !== false
    ) {
        return 'MySQL server could not be reached.';
    }
    return 'Database connection failed.';
}

final class Database
{
    private static ?PDO $instance = null;

    private function __construct()
    {
    }

    public static function getConnection(): PDO
    {
        if (self::$instance instanceof PDO) {
            return self::$instance;
        }

        if (!extension_loaded('pdo') || !extension_loaded('pdo_mysql')) {
            $err = 'PDO MySQL driver (pdo_mysql) is not enabled in php.ini.';
            error_log(date('Y-m-d H:i:s') . ' DB ERROR: ' . $err);
            app_log('ERROR', 'Database connection failed', ['error' => $err]);
            throw new RuntimeException('MySQL PDO driver is unavailable.');
        }

        $host = env_val('DB_HOST', '127.0.0.1');
        $port = env_val('DB_PORT', '3306');
        $name = env_val('DB_NAME', 'cloud_kitchen');
        $user = env_val('DB_USER', 'root');
        $pass = env_val('DB_PASSWORD', env_val('DB_PASS', '3141'));
        $charset = env_val('DB_CHARSET', 'utf8mb4');

        $dsn = "mysql:host={$host};port={$port};dbname={$name};charset={$charset}";

        try {
            $pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            $offset = date('P');
            $pdo->exec('SET time_zone = ' . $pdo->quote($offset));
            self::$instance = $pdo;
            return self::$instance;
        } catch (PDOException $e) {
            error_log(date('Y-m-d H:i:s') . ' DB ERROR: ' . $e->getMessage());
            app_log('ERROR', 'Database connection failed', [
                'host' => $host,
                'port' => $port,
                'database' => $name,
                'user' => $user,
                'error' => $e->getMessage(),
            ]);
            throw new RuntimeException(classify_pdo_error($e));
        }
    }
}

try {
    $pdo = Database::getConnection();
} catch (Throwable $e) {
    if (!headers_sent()) {
        if (function_exists('send_security_headers')) {
            send_security_headers();
        } else {
            header('Content-Type: application/json; charset=utf-8');
        }
        http_response_code(500);
    }
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
