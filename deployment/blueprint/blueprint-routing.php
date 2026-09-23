<?php
/**
 * Plugin Name: Tunca Blueprint Routing
 * Description: Theme-independent dashboard URLs for the private blueprint.
 */

defined('ABSPATH') || exit;

final class Tunca_Blueprint_Routing
{
    public static function register(): void
    {
        foreach (['site_url', 'network_site_url', 'admin_url', 'network_admin_url', 'wp_redirect'] as $hook) {
            add_filter($hook, [self::class, 'rewrite']);
        }
    }

    public static function rewrite(string $url): string
    {
        $origin = rtrim(WP_SITEURL, '/');
        // Only rewrite this installation's URLs, including root-relative redirects.
        if (str_starts_with($url, $origin . '/')) {
            $prefix = $origin;
            $path = substr($url, strlen($origin));
        } elseif (str_starts_with($url, '/') && !str_starts_with($url, '//')) {
            $prefix = '';
            $path = $url;
        } else {
            return $url;
        }

        $base = '/' . BLUEPRINT_DASHBOARD_SLUG;
        if (preg_match('~^/wp-admin(?=/|[?#]|$)~', $path)) {
            return $prefix . preg_replace('~^/wp-admin~', $base, $path);
        }
        if (preg_match('~^/wp-login\.php(?=[?#]|$)~', $path)) {
            return $prefix . preg_replace('~^/wp-login\.php~', $base . '/login', $path);
        }
        return $url;
    }
}

Tunca_Blueprint_Routing::register();
