<?php
/** Plugin Name: Tunca temporary demo guard */
defined('ABSPATH') || exit;
if (!defined('DEMO_ID') || !defined('DEMO_EXPIRES_AT')) {
    http_response_code(503);
    exit('Demo unavailable.');
}
// Preparation is local CLI only; web requests can never opt out.
if (defined('WP_CLI') && WP_CLI) {
    return;
}
if (time() >= DEMO_EXPIRES_AT) {
    http_response_code(410);
    header('Cache-Control: no-store');
    exit('This demo has expired.');
}
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow, noarchive');

add_filter('pre_wp_mail', '__return_false');
add_filter('pre_update_option', static fn($value, $name, $old) => $old, PHP_INT_MAX, 3);
foreach (['update_core', 'update_plugins', 'update_themes'] as $update) {
    add_filter('pre_site_transient_' . $update, static fn() => (object) ['last_checked' => time(), 'response' => [], 'no_update' => []]);
}
add_filter('pre_http_request', static fn() => new WP_Error('demo_external_http', 'External requests are disabled in this demo.'), PHP_INT_MAX);
add_filter('xmlrpc_enabled', '__return_false');
add_filter('wp_is_application_passwords_available', '__return_false');
add_filter('automatic_updater_disabled', '__return_true');
add_filter('auto_update_core', '__return_false');
add_filter('auto_update_plugin', '__return_false');
add_filter('auto_update_theme', '__return_false');
add_filter('pre_schedule_event', '__return_false');
add_filter('pre_reschedule_event', '__return_false');
add_filter('wp_sitemaps_enabled', '__return_false');
add_filter('pre_option_users_can_register', '__return_zero');
add_filter('upload_mimes', static fn() => [
    'jpg|jpeg|jpe' => 'image/jpeg', 'png' => 'image/png', 'gif' => 'image/gif',
    'webp' => 'image/webp', 'avif' => 'image/avif',
]);
add_filter('wp_handle_upload_prefilter', static function ($file) {
    if (!preg_match('/\.(jpe?g|png|gif|webp|avif)$/i', $file['name'])) {
        $file['error'] = 'Only raster images may be uploaded to this demo.';
    } elseif ($file['size'] > 8 * 1024 * 1024) {
        $file['error'] = 'Please choose an image smaller than 8 MB.';
    }
    return $file;
});

add_filter('map_meta_cap', static function ($caps, $cap) {
    $blocked = [
        'manage_options', 'edit_users', 'create_users', 'delete_users', 'promote_users',
        'edit_user', 'delete_user', 'promote_user', 'remove_user', 'list_users',
        'install_plugins', 'activate_plugins', 'update_plugins', 'delete_plugins', 'edit_plugins',
        'install_themes', 'switch_themes', 'update_themes', 'delete_themes', 'edit_themes',
        'edit_theme_options', 'customize', 'update_core', 'export', 'import',
        'unfiltered_html', 'unfiltered_upload', 'manage_network',
    ];
    return in_array($cap, $blocked, true) ? ['do_not_allow'] : $caps;
}, PHP_INT_MAX, 2);
add_action('admin_init', static function () {
    global $pagenow;
    if (in_array($pagenow, ['options.php', 'options-general.php', 'plugins.php', 'plugin-install.php', 'plugin-editor.php', 'themes.php', 'theme-install.php', 'theme-editor.php', 'update.php', 'update-core.php', 'users.php', 'user-new.php', 'user-edit.php', 'profile.php', 'import.php', 'export.php', 'customize.php'], true)) {
        wp_die('This screen is unavailable in the demo.', '', ['response' => 403]);
    }
});
add_action('init', static function () {
    $file = basename($_SERVER['SCRIPT_FILENAME'] ?? '');
    if (in_array($file, ['xmlrpc.php', 'wp-cron.php', 'wp-signup.php', 'wp-activate.php'], true)) {
        wp_die('Unavailable in this demo.', '', ['response' => 403]);
    }
});
add_filter('rest_pre_dispatch', static function ($result, $server, $request) {
    if (preg_match('~^/wp/v2/(users|settings|plugins|themes|application-passwords)(?:/|$)~', $request->get_route())) {
        return new WP_Error('demo_restricted', 'Unavailable in this demo.', ['status' => 403]);
    }
    // Third-party write endpoints bypass WordPress editorial capability checks.
    if (!in_array($request->get_method(), ['GET', 'HEAD', 'OPTIONS'], true)
        && !preg_match('~^/wp/v2/(posts|pages|media|blocks|categories|tags|search)(?:/|$)~', $request->get_route())) {
        return new WP_Error('demo_restricted', 'Unavailable in this demo.', ['status' => 403]);
    }
    return $result;
}, PHP_INT_MAX, 3);

function tunca_demo_url($url) {
    if (!is_string($url)) {
        return $url;
    }
    $home = rtrim(WP_SITEURL, '/');
    $prefix = '/' . DEMO_ID;
    if ($url === $home || str_starts_with($url, $home . '/') || str_starts_with($url, $home . '?')) {
        $path = substr($url, strlen($home));
        $base = $home;
    } elseif (str_starts_with($url, '/') && !str_starts_with($url, '//')) {
        $path = str_starts_with($url, $prefix . '/') || $url === $prefix ? substr($url, strlen($prefix)) : $url;
        $base = $prefix;
    } else {
        return $url;
    }
    $path = preg_replace('~^/wp-admin(?=/|[?#]|$)~', '/' . DEMO_DASHBOARD_SLUG, $path);
    $path = preg_replace('~^/wp-login\.php(?=[?#]|$)~', '/' . DEMO_DASHBOARD_SLUG . '/login', $path);
    return $base . $path;
}
foreach (['home_url', 'site_url', 'network_site_url', 'admin_url', 'network_admin_url', 'wp_redirect', 'login_url', 'logout_url', 'lostpassword_url'] as $hook) {
    add_filter($hook, 'tunca_demo_url', 99);
}
// Rewrite root-relative editable links without touching off-site or fragment URLs.
add_filter('render_block', static function ($html) {
    if (!class_exists('WP_HTML_Tag_Processor')) {
        return $html;
    }
    $tags = new WP_HTML_Tag_Processor($html);
    while ($tags->next_tag()) {
        foreach (['href', 'src', 'action', 'poster'] as $attribute) {
            $value = $tags->get_attribute($attribute);
            if (is_string($value) && str_starts_with($value, '/') && !str_starts_with($value, '//')) {
                $tags->set_attribute($attribute, tunca_demo_url($value));
            }
        }
    }
    return $tags->get_updated_html();
}, 99);
