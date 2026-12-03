<?php
/**
 * Secure File Upload Helper for Menu Images
 */

require_once __DIR__ . '/../config/env.php';

function handle_menu_image_upload(array $file): string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new InvalidArgumentException('Image upload failed with code ' . (int) ($file['error'] ?? -1));
    }

    $maxBytes = 5 * 1024 * 1024; // 5 MB
    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > $maxBytes) {
        throw new InvalidArgumentException('Image file size must be between 1 byte and 5 MB.');
    }

    $tmpName = $file['tmp_name'] ?? '';
    if ($tmpName === '' || !is_uploaded_file($tmpName)) {
        throw new InvalidArgumentException('Invalid uploaded file source.');
    }

    // Strict MIME verification using magic bytes (blocks SVG/HTML/PHP uploads)
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmpName);

    $allowedMimeToExt = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    if (!is_string($mime) || !isset($allowedMimeToExt[$mime])) {
        throw new InvalidArgumentException('Only JPG, PNG, and WebP images are permitted.');
    }

    // Verify image header integrity
    if (@getimagesize($tmpName) === false) {
        throw new InvalidArgumentException('Uploaded file is not a valid raster image.');
    }

    if (!is_dir(CK_UPLOAD_MENU_DIR) && !mkdir(CK_UPLOAD_MENU_DIR, 0775, true)) {
        throw new RuntimeException('Failed to initialize menu upload directory.');
    }

    $ext = $allowedMimeToExt[$mime];
    $filename = 'dish_' . date('Ymd_His') . '_' . bin2hex(random_bytes(5)) . '.' . $ext;
    $destination = CK_UPLOAD_MENU_DIR . '/' . $filename;

    if (!move_uploaded_file($tmpName, $destination)) {
        throw new RuntimeException('Unable to save uploaded menu image.');
    }

    return '/uploads/menu/' . $filename;
}
