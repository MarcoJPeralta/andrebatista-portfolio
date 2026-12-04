<?php
/**
 * Projects → Import from Behance: creates one project per entry of seed-projects.json, with its
 * pictures copied into the media library. Runs two projects per request (the page continues on its
 * own) so a shared host never times out. Projects that already exist (same slug) are skipped, so it
 * is safe to run again.
 *
 * Also available from the command line: wp andre import
 */

defined( 'ABSPATH' ) || exit;

const ANDRE_CDN = 'https://mir-s3-cdn-cf.behance.net/';

function andre_seed() {
	$file = __DIR__ . '/seed-projects.json';
	$data = file_exists( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : [];
	return is_array( $data ) ? $data : [];
}

function andre_seed_pending() {
	return array_values( array_filter( andre_seed(), fn( $p ) => ! get_page_by_path( $p['slug'], OBJECT, ANDRE_PT ) ) );
}

/** Imports one seed entry. Returns the new post id or a WP_Error. */
function andre_import_one( array $p ) {
	require_once ABSPATH . 'wp-admin/includes/media.php';
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';

	$count   = count( andre_seed() );
	$post_id = wp_insert_post( [
		'post_type'    => ANDRE_PT,
		'post_status'  => 'publish',
		'post_title'   => $p['title'],
		'post_name'    => $p['slug'],
		'post_excerpt' => $p['summary'],
		'post_content' => "<!-- wp:paragraph -->\n<p>" . esc_html( $p['summary'] ) . "</p>\n<!-- /wp:paragraph -->",
		'menu_order'   => max( 0, $count - 1 - (int) $p['order'] ), // newest first, as on Behance
	], true );
	if ( is_wp_error( $post_id ) ) {
		return $post_id;
	}

	update_post_meta( $post_id, 'client', $p['client'] );
	update_post_meta( $post_id, 'year', (int) $p['year'] );
	update_post_meta( $post_id, 'behance_url', $p['behance'] );
	update_post_meta( $post_id, 'featured', (int) $p['year'] >= 2019 && count( $p['images'] ) >= 5 );
	wp_set_object_terms( $post_id, $p['disciplines'], ANDRE_TAX );
	if ( ! empty( $p['tags'] ) ) {
		update_post_meta( $post_id, 'behance_tags', implode( ', ', $p['tags'] ) );
	}

	$alt = fn( $n ) => sprintf( '%s for %s, picture %d', $p['title'], $p['client'], $n );

	$cover = media_sideload_image( ANDRE_CDN . 'projects/' . $p['cover'], $post_id, $p['title'], 'id' );
	if ( ! is_wp_error( $cover ) ) {
		set_post_thumbnail( $post_id, $cover );
		update_post_meta( $cover, '_wp_attachment_image_alt', $p['title'] . ' for ' . $p['client'] );
	}

	$gallery = [];
	$hero    = 0;
	$widest  = 0;
	foreach ( $p['images'] as $i => [ $path, $w, $h ] ) {
		$id = media_sideload_image( ANDRE_CDN . 'project_modules/' . $path, $post_id, $alt( $i + 1 ), 'id' );
		if ( is_wp_error( $id ) ) {
			continue;
		}
		update_post_meta( $id, '_wp_attachment_image_alt', $alt( $i + 1 ) );
		$gallery[] = $id;
		$meta = wp_get_attachment_metadata( $id );
		$real = (int) ( $meta['width'] ?? $w );
		// The hero is the widest landscape picture of the project.
		if ( $real > $widest && ( $meta['height'] ?? $h ) < $real ) {
			$widest = $real;
			$hero   = $id;
		}
	}
	update_post_meta( $post_id, 'gallery', $gallery );
	if ( $hero ) {
		update_post_meta( $post_id, 'hero_image', $hero );
	}
	return $post_id;
}

add_action( 'admin_menu', function () {
	add_submenu_page( 'edit.php?post_type=' . ANDRE_PT, 'Import from Behance', 'Import from Behance', 'manage_options', 'andre-import', 'andre_import_page' );
} );

function andre_import_page() {
	$done = [];
	if ( isset( $_POST['andre_import'] ) && check_admin_referer( 'andre_import' ) && current_user_can( 'manage_options' ) ) {
		@set_time_limit( 300 );
		foreach ( array_slice( andre_seed_pending(), 0, 2 ) as $p ) {
			$r      = andre_import_one( $p );
			$done[] = is_wp_error( $r ) ? $p['title'] . ': ' . $r->get_error_message() : $p['title'];
		}
	}
	$pending = andre_seed_pending();
	$total   = count( andre_seed() );
	?>
	<div class="wrap">
		<h1>Import from Behance</h1>
		<p><?php echo esc_html( sprintf( '%d of %d projects imported.', $total - count( $pending ), $total ) ); ?></p>
		<?php if ( $done ) : ?>
			<div class="notice notice-success"><p>Imported: <?php echo esc_html( implode( ' · ', $done ) ); ?></p></div>
		<?php endif; ?>
		<?php if ( $pending ) : ?>
			<p>Each step copies two projects and their pictures into the media library. The page goes on by itself until all are in; leave it open.</p>
			<form method="post" id="andre-import">
				<?php wp_nonce_field( 'andre_import' ); ?>
				<input type="hidden" name="andre_import" value="1">
				<?php submit_button( $done ? 'Importing… (continue)' : 'Import the projects', 'primary', 'submit', false ); ?>
			</form>
			<?php if ( $done ) : ?>
				<script>setTimeout(function () { document.getElementById('andre-import').submit(); }, 400);</script>
			<?php endif; ?>
		<?php else : ?>
			<p><strong>All projects are in.</strong> Open <a href="<?php echo esc_url( admin_url( 'edit.php?post_type=' . ANDRE_PT ) ); ?>">Projects</a> to edit the texts, pick heroes and set what is featured.</p>
		<?php endif; ?>
	</div>
	<?php
}

if ( defined( 'WP_CLI' ) && WP_CLI ) {
	WP_CLI::add_command( 'andre import', function () {
		foreach ( andre_seed_pending() as $p ) {
			$r = andre_import_one( $p );
			is_wp_error( $r ) ? WP_CLI::warning( $p['title'] . ': ' . $r->get_error_message() ) : WP_CLI::log( 'Imported ' . $p['title'] );
		}
		WP_CLI::success( 'Done.' );
	} );
}
