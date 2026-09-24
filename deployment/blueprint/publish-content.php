<?php
/** Explicitly scoped editorial publication; never exports users or database tables. */
if (!defined('WP_CLI') || !WP_CLI) exit(1);
[$mode, $file] = $args;
$option_names = ['blogname', 'blogdescription', 'show_on_front', 'page_on_front', 'page_for_posts', 'permalink_structure'];
function tunca_publication_value($value, $source, $target) {
    if (is_array($value)) return array_map(static fn($item) => tunca_publication_value($item, $source, $target), $value);
    if (is_object($value)) throw new RuntimeException('Unsupported content object');
    return is_string($value) ? str_replace($source, $target, $value) : $value;
}
if ($mode === 'export') {
    if (home_url() !== 'https://blueprint.tunca.local') throw new RuntimeException('Unexpected source');
    $data = ['source' => home_url(), 'posts' => [], 'options' => []];
    foreach (get_posts(['post_type' => ['page', 'wp_block', 'attachment'], 'post_status' => ['publish', 'inherit'], 'numberposts' => -1, 'orderby' => 'ID', 'order' => 'ASC']) as $post) {
        $record = array_intersect_key((array) $post, array_flip(['ID', 'post_type', 'post_status', 'post_name', 'post_title', 'post_content', 'post_excerpt', 'post_parent', 'menu_order', 'post_mime_type', 'guid']));
        $record['meta'] = [];
        foreach (get_post_meta($post->ID) as $key => $values) {
            if (preg_match('/password|secret|token|api.?key|licen[cs]e|credential|^_edit_/i', $key)) continue;
            $record['meta'][$key] = array_map('maybe_unserialize', $values);
        }
        $data['posts'][] = $record;
    }
    foreach ($option_names as $name) $data['options'][$name] = get_option($name);
    if (file_exists($file)) throw new RuntimeException('Publication already exists');
    file_put_contents($file, wp_json_encode($data, JSON_THROW_ON_ERROR));
    chmod($file, 0600);
    WP_CLI::success('Exported ' . count($data['posts']) . ' curated content records. No users or database dump.');
    return;
}
if ($mode !== 'import' || home_url() !== 'https://blueprint.tunca.site') throw new RuntimeException('Unexpected publication target');
$data = json_decode(file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
if ($data['source'] !== 'https://blueprint.tunca.local') throw new RuntimeException('Unexpected publication source');
// Preserve IDs used by ACF fields and nested blocks. Refuse every unrelated collision.
foreach ($data['posts'] as $post) {
    $existing = get_post($post['ID']);
    if ($existing && ($existing->post_type !== $post['post_type'] || $existing->post_name !== $post['post_name'])) {
        throw new RuntimeException('Unrelated production content ID collision: ' . $post['ID']);
    }
}
$admins = get_users(['role' => 'administrator', 'fields' => 'ID', 'number' => 1]);
if (!$admins) throw new RuntimeException('Production administrator required');
foreach ($data['posts'] as $record) {
    $record = tunca_publication_value($record, $data['source'], home_url());
    $id = (int) $record['ID'];
    $meta = $record['meta'];
    unset($record['meta']);
    $record['post_author'] = $admins[0];
    if (!get_post($id)) { unset($record['ID']); $record['import_id'] = $id; }
    $saved = wp_insert_post(wp_slash($record), true);
    if (is_wp_error($saved) || $saved !== $id) throw new RuntimeException('Content publication failed');
    foreach ($meta as $key => $values) {
        delete_post_meta($id, $key);
        foreach ($values as $value) add_post_meta($id, $key, wp_slash($value));
    }
}
foreach ($option_names as $name) if (array_key_exists($name, $data['options'])) update_option($name, $data['options'][$name]);
update_option('blog_public', '0');
WP_CLI::success('Published curated content; production users, credentials and unrelated options preserved.');
