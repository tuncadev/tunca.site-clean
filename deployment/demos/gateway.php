<?php
/** All-request gateway. WordPress files live outside the public document root. */
declare(strict_types=1);
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
function demo_stop(int $status): never {
    http_response_code($status);
    exit($status === 410 ? 'This demo is unavailable or has expired.' : 'Demo unavailable.');
}
$settings = require '/home/citymody/tunca.site/shared/demos/gateway-config.php';
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
if (!preg_match('~^/([a-f0-9]{32})(/.*)?$~D', $path, $match)) demo_stop(404);
$id = $match[1];
$relative = $match[2] ?? '/';
if (str_contains($relative, "\0") || str_contains($relative, '\\') || preg_match('~(?:^|/)\.~', $relative)) demo_stop(404);
try {
    $database = new SQLite3($settings['database'], SQLITE3_OPEN_READONLY);
    $database->busyTimeout(1000);
    $query = $database->prepare('SELECT status,expires_at FROM proposal_demos WHERE id=:id');
    $query->bindValue(':id', $id, SQLITE3_TEXT);
    $row = $query->execute()->fetchArray(SQLITE3_ASSOC);
    $database->close();
} catch (Throwable $error) { demo_stop(503); }
if (!$row || $row['status'] !== 'ready' || (int) $row['expires_at'] <= (int) (microtime(true) * 1000)) demo_stop(410);
$instance = $settings['root'] . '/' . $id;
if (!is_file($instance . '/.ready') || is_link($instance)) demo_stop(410);
$public = $instance . '/public';
$slug = $settings['slug'];
if ($relative === '/' . $slug . '/login') $relative = '/wp-login.php';
elseif ($relative === '/' . $slug || str_starts_with($relative, '/' . $slug . '/')) {
    $relative = '/wp-admin' . substr($relative, strlen($slug) + 1);
}
if (preg_match('~^/(?:wp-config\.php|xmlrpc\.php|wp-cron\.php|wp-signup\.php|wp-activate\.php|wp-admin/(?:install|upgrade|setup-config)\.php)$~i', $relative)
    || preg_match('~^/wp-content/uploads/.*\.(?:php\d*|phtml|phar|svg|html?|js)$~i', $relative)) demo_stop(404);
$target = $public . $relative;
if (is_dir($target)) $target = rtrim($target, '/') . '/index.php';
if (!is_file($target)) {
    if (pathinfo($relative, PATHINFO_EXTENSION) !== '') demo_stop(404);
    $target = $public . '/index.php';
}
$resolved = realpath($target);
if (!$resolved || !str_starts_with($resolved, $public . '/') || is_link($target)) demo_stop(404);
// Allow only this request's PHP-verified upload files, never the shared temp directory.
$uploadPaths = [];
function demo_upload_paths($names, array &$paths): void {
    if (is_array($names)) {
        foreach ($names as $name) demo_upload_paths($name, $paths);
    } elseif (is_string($names) && is_uploaded_file($names)) {
        $resolved = realpath($names);
        if (!$resolved || str_contains($resolved, PATH_SEPARATOR)) demo_stop(503);
        $paths[] = $resolved;
    }
}
foreach ($_FILES as $file) demo_upload_paths($file['tmp_name'], $uploadPaths);
// Narrow before any theme/plugin executes. It cannot widen open_basedir again.
if (ini_set('open_basedir', implode(PATH_SEPARATOR, array_merge([$instance], $uploadPaths))) === false) demo_stop(503);
ini_set('session.save_path', $instance . '/private-tmp');
ini_set('display_errors', '0');
unset($database, $query, $row, $settings);
if (strtolower(pathinfo($resolved, PATHINFO_EXTENSION)) !== 'php') {
    $types = ['css'=>'text/css', 'js'=>'text/javascript', 'json'=>'application/json',
        'jpg'=>'image/jpeg', 'jpeg'=>'image/jpeg', 'png'=>'image/png', 'gif'=>'image/gif',
        'webp'=>'image/webp', 'avif'=>'image/avif', 'svg'=>'image/svg+xml', 'ico'=>'image/x-icon',
        'woff'=>'font/woff', 'woff2'=>'font/woff2', 'ttf'=>'font/ttf', 'pdf'=>'application/pdf',
        'mp4'=>'video/mp4', 'webm'=>'video/webm', 'mp3'=>'audio/mpeg'];
    $extension = strtolower(pathinfo($resolved, PATHINFO_EXTENSION));
    if (!isset($types[$extension])) demo_stop(404);
    header('Content-Type: ' . $types[$extension]);
    header('Content-Length: ' . filesize($resolved));
    if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') readfile($resolved);
    exit;
}
$_SERVER['DOCUMENT_ROOT'] = $public;
$_SERVER['SCRIPT_FILENAME'] = $resolved;
$_SERVER['SCRIPT_NAME'] = '/' . $id . substr($resolved, strlen($public));
$_SERVER['PHP_SELF'] = $_SERVER['SCRIPT_NAME'];
unset($_SERVER['PATH_INFO'], $_SERVER['HTTP_PROXY']);
chdir(dirname($resolved));
require $resolved;
