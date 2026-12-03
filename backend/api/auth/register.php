<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/security.php';
require_once __DIR__ . '/../../helpers/audit.php';

register_api_exception_handler();
require_method('POST');

$input = read_json_body();
$name = clean_text($input['name'] ?? '', 120);
$email = strtolower(clean_text($input['email'] ?? '', 160));
$phone = clean_text($input['phone'] ?? '', 30);
$password = (string) ($input['password'] ?? '');
$confirmPassword = (string) ($input['confirm_password'] ?? '');

$errors = [];
if (mb_strlen($name) < 2) {
    $errors['name'] = 'Please enter your full name (at least 2 characters).';
}
if (!is_valid_email($email)) {
    $errors['email'] = 'Please enter a valid email address.';
}
if (!is_valid_phone($phone)) {
    $errors['phone'] = 'Please enter a valid contact phone number.';
}
if (strlen($password) < 8) {
    $errors['password'] = 'Password must be at least 8 characters long.';
}
if ($password !== $confirmPassword) {
    $errors['confirm_password'] = 'Passwords do not match.';
}

if ($errors !== []) {
    json_error('Please correct the highlighted registration fields.', 422, $errors);
}

$pdo = Database::getConnection();

$existsStmt = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
$existsStmt->execute([':email' => $email]);
if ($existsStmt->fetch()) {
    json_error('An account with this email address already exists.', 409, ['email' => 'Email already registered.']);
}

$roleStmt = $pdo->prepare("SELECT id FROM roles WHERE slug = 'customer' LIMIT 1");
$roleStmt->execute();
$roleRow = $roleStmt->fetch();
$roleId = $roleRow ? (int) $roleRow['id'] : 3;

$passwordHash = password_hash($password, PASSWORD_BCRYPT);

// Public registration ALWAYS enforces the 'customer' role regardless of any client input
$insert = $pdo->prepare(
    "INSERT INTO users (role_id, role, name, email, phone, password_hash, status)
     VALUES (:role_id, 'customer', :name, :email, :phone, :password_hash, 'active')"
);
$insert->execute([
    ':role_id' => $roleId,
    ':name' => $name,
    ':email' => $email,
    ':phone' => $phone,
    ':password_hash' => $passwordHash,
]);

$userId = (int) $pdo->lastInsertId();
record_audit_log($pdo, $userId, 'customer', 'auth.registered', 'user', $userId, null, [
    'email' => $email,
    'role' => 'customer',
]);

json_success([
    'user' => [
        'id' => $userId,
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
        'role' => 'customer',
    ],
], 'Account Created Successfully', 201);
