<?php
/** Private, CLI-only sanitization of an already-cloned database. */
if (!defined('WP_CLI') || !WP_CLI || !defined('DEMO_ID')) {
    exit(1);
}
$path = getenv('TUNCA_DEMO_PREPARE');
$data = json_decode(file_get_contents($path), true, 8, JSON_THROW_ON_ERROR);
require_once ABSPATH . 'wp-admin/includes/user.php';

// Retain editorial capabilities only; no settings, accounts, code or imports.
remove_role('demo_editor');
add_role('demo_editor', 'Demo editor', array_fill_keys([
    'read', 'edit_posts', 'edit_pages', 'edit_others_posts', 'edit_others_pages',
    'edit_published_posts', 'edit_published_pages', 'publish_posts', 'publish_pages',
    'delete_posts', 'delete_pages', 'delete_published_posts', 'delete_published_pages',
    'upload_files', 'read_private_posts', 'read_private_pages',
], true));
$login = sanitize_user($data['username'], true);
if (!$login || strlen($data['password']) < 20) {
    throw new RuntimeException('Invalid demo account');
}
// First create a temporary unique account, then remove every source identity.
$new_id = wp_insert_user([
    'user_login' => 'demo_' . DEMO_ID,
    'user_pass' => $data['password'],
    'user_email' => 'demo-' . DEMO_ID . '@example.invalid',
    'display_name' => 'Demo editor',
    'role' => 'demo_editor',
]);
if (is_wp_error($new_id)) {
    throw new RuntimeException('Cannot create demo account');
}
foreach (get_users(['fields' => 'ID']) as $id) {
    if ((int) $id !== (int) $new_id) {
        wp_delete_user($id, $new_id);
    }
}
global $wpdb;
$wpdb->update($wpdb->users, ['user_login' => $login, 'user_nicename' => $login], ['ID' => $new_id]);
clean_user_cache($new_id);
$wpdb->query("DELETE FROM {$wpdb->usermeta} WHERE meta_key IN ('session_tokens','_application_passwords')");

function tunca_demo_scrub($value) {
    if (!is_array($value)) {
        return is_object($value) ? null : $value;
    }
    foreach ($value as $key => $child) {
        if (preg_match('/password|passwd|secret|token|api.?key|licen[cs]e|private.?key|smtp|oauth|credential|access.?key/i', (string) $key)) {
            unset($value[$key]);
        } else {
            $value[$key] = tunca_demo_scrub($child);
        }
    }
    return $value;
}
$names = $wpdb->get_col("SELECT option_name FROM {$wpdb->options}");
foreach ($names as $name) {
    if (preg_match('/password|passwd|secret|token|api.?key|licen[cs]e|private.?key|smtp|oauth|credential|access.?key|^_transient_|^_site_transient_|^cron$|^rewrite_rules$/i', $name)) {
        delete_option($name);
        continue;
    }
    $value = get_option($name);
    $clean = tunca_demo_scrub($value);
    if ($clean !== $value) {
        update_option($name, $clean);
    }
}
// Secrets can also occur in plugin-owned metadata.
foreach ([$wpdb->postmeta, $wpdb->termmeta, $wpdb->usermeta] as $table) {
    $wpdb->query("DELETE FROM `{$table}` WHERE meta_key REGEXP 'password|passwd|secret|token|api.?key|licen[cs]e|private.?key|smtp|oauth|credential|access.?key'");
}

// Remove persisted API credentials and visitor sessions in common custom tables.
$tables = $wpdb->get_col('SHOW TABLES');
foreach ($tables as $table) {
    if (str_starts_with($table, $wpdb->prefix)
        && preg_match('/(?:api_keys|oauth|access_tokens|sessions|credentials)$/i', $table)
        && preg_match('/^[A-Za-z0-9_]+$/', $table)) {
        $wpdb->query("TRUNCATE TABLE `{$table}`");
    }
}

update_option('admin_email', 'demo@example.invalid');
delete_option('new_admin_email');
update_option('users_can_register', 0);
update_option('blog_public', 0);
update_option('default_role', 'demo_editor');
update_option('auto_update_plugins', []);
update_option('auto_update_themes', []);
wp_cache_flush();
