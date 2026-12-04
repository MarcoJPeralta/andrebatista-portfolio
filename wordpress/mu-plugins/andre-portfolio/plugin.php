<?php
/**
 * André Batista Portfolio: everything WordPress does for the headless site.
 *
 *   Projects        custom post type "project" at /wp-json/wp/v2/projects
 *   Disciplines     taxonomy "discipline" (Branding, Campaigns, Events, Spaces, Product)
 *   Project details client, year, role, credits, Behance link, featured, hero image and gallery
 *   Site settings   Projects → Site settings, served at /wp-json/andre/v1/site
 *   Revalidation    tells Next.js to refresh as soon as anything is saved
 *   Import          Projects → Import from Behance (one click, runs in small batches)
 *
 * wp-config.php:
 *   define( 'ANDRE_FRONTEND_URL', 'https://andrebatista.pt' );      // the Next.js site, no trailing slash
 *   define( 'ANDRE_REVALIDATE_SECRET', 'a-long-random-string' );    // the same value as REVALIDATE_SECRET in Next.js
 */

defined( 'ABSPATH' ) || exit;

const ANDRE_PT = 'project';
const ANDRE_TAX = 'discipline';
const ANDRE_OPT = 'andre_site';

require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/import.php';

/* ------------------------------------------------------------------ */
/* Content model                                                       */
/* ------------------------------------------------------------------ */

add_action( 'init', function () {
	register_post_type( ANDRE_PT, [
		'labels'        => [
			'name'               => 'Projects',
			'singular_name'      => 'Project',
			'add_new'            => 'Add project',
			'add_new_item'       => 'Add new project',
			'edit_item'          => 'Edit project',
			'new_item'           => 'New project',
			'view_item'          => 'View project',
			'search_items'       => 'Search projects',
			'not_found'          => 'No projects yet',
			'all_items'          => 'All projects',
			'menu_name'          => 'Projects',
		],
		'public'        => true,
		'show_in_rest'  => true,
		'rest_base'     => 'projects',
		'menu_position' => 4,
		'menu_icon'     => 'dashicons-portfolio',
		'has_archive'   => false,
		'rewrite'       => [ 'slug' => 'work' ],
		'supports'      => [ 'title', 'editor', 'excerpt', 'thumbnail', 'page-attributes', 'custom-fields', 'revisions' ],
	] );

	register_taxonomy( ANDRE_TAX, ANDRE_PT, [
		'labels'            => [
			'name'          => 'Disciplines',
			'singular_name' => 'Discipline',
			'add_new_item'  => 'Add discipline',
			'menu_name'     => 'Disciplines',
		],
		'hierarchical'      => true,
		'show_in_rest'      => true,
		'show_admin_column' => true,
		'rewrite'           => [ 'slug' => 'discipline' ],
	] );

	$meta = [
		'client'      => [ 'type' => 'string', 'default' => '' ],
		'year'        => [ 'type' => 'integer', 'default' => 0 ],
		'role'        => [ 'type' => 'string', 'default' => '' ],
		'credits'     => [ 'type' => 'string', 'default' => '' ],
		'behance_url' => [ 'type' => 'string', 'default' => '' ],
		'featured'    => [ 'type' => 'boolean', 'default' => false ],
		'hero_image'  => [ 'type' => 'integer', 'default' => 0 ],
	];
	foreach ( $meta as $key => $args ) {
		register_post_meta( ANDRE_PT, $key, $args + [
			'single'        => true,
			'show_in_rest'  => true,
			'auth_callback' => fn() => current_user_can( 'edit_posts' ),
		] );
	}
	register_post_meta( ANDRE_PT, 'gallery', [
		'type'          => 'array',
		'single'        => true,
		'default'       => [],
		'show_in_rest'  => [ 'schema' => [ 'type' => 'array', 'items' => [ 'type' => 'integer' ] ] ],
		'auth_callback' => fn() => current_user_can( 'edit_posts' ),
	] );
} );

// The five disciplines exist from the start, so the first project can be filed straight away.
add_action( 'init', function () {
	if ( get_option( 'andre_disciplines_seeded' ) ) {
		return;
	}
	foreach ( [ 'Branding', 'Campaigns', 'Events', 'Spaces', 'Product' ] as $name ) {
		if ( ! term_exists( $name, ANDRE_TAX ) ) {
			wp_insert_term( $name, ANDRE_TAX );
		}
	}
	update_option( 'andre_disciplines_seeded', 1 );
}, 20 );

/* ------------------------------------------------------------------ */
/* REST: images ready to use, so Next.js never needs a second request  */
/* ------------------------------------------------------------------ */

function andre_image( $id, $size = 'full' ) {
	$id = (int) $id;
	if ( ! $id ) {
		return null;
	}
	$src = wp_get_attachment_image_src( $id, $size );
	if ( ! $src ) {
		return null;
	}
	return [
		'id'     => $id,
		'src'    => $src[0],
		'width'  => (int) $src[1],
		'height' => (int) $src[2],
		'alt'    => (string) get_post_meta( $id, '_wp_attachment_image_alt', true ),
	];
}

add_action( 'rest_api_init', function () {
	register_rest_field( ANDRE_PT, 'images', [
		'schema'       => [ 'type' => 'object', 'readonly' => true ],
		'get_callback' => function ( $post ) {
			$gallery = array_values( array_filter( array_map( 'andre_image', (array) get_post_meta( $post['id'], 'gallery', true ) ) ) );
			$hero_id = (int) get_post_meta( $post['id'], 'hero_image', true );
			return [
				'cover'   => andre_image( get_post_thumbnail_id( $post['id'] ) ),
				'hero'    => $hero_id ? andre_image( $hero_id ) : null,
				'gallery' => $gallery,
			];
		},
	] );

	register_rest_field( ANDRE_PT, 'discipline_list', [
		'schema'       => [ 'type' => 'array', 'readonly' => true ],
		'get_callback' => function ( $post ) {
			$terms = get_the_terms( $post['id'], ANDRE_TAX );
			if ( ! $terms || is_wp_error( $terms ) ) {
				return [];
			}
			return array_map( fn( $t ) => [ 'slug' => $t->slug, 'name' => html_entity_decode( $t->name ) ], $terms );
		},
	] );
} );

// Every project, menu order first: the order André sets with "Order" in the editor.
add_filter( 'rest_' . ANDRE_PT . '_collection_params', function ( $params ) {
	$params['orderby']['enum'][] = 'menu_order';
	$params['per_page']['maximum'] = 200;
	return $params;
} );

/* ------------------------------------------------------------------ */
/* The project details box                                             */
/* ------------------------------------------------------------------ */

add_action( 'add_meta_boxes', function () {
	add_meta_box( 'andre-project', 'Project details', 'andre_project_box', ANDRE_PT, 'normal', 'high' );
} );

add_action( 'admin_enqueue_scripts', function ( $hook ) {
	$screen = get_current_screen();
	if ( ! $screen || ANDRE_PT !== $screen->post_type || ! in_array( $hook, [ 'post.php', 'post-new.php' ], true ) ) {
		return;
	}
	wp_enqueue_media();
	wp_enqueue_script( 'andre-admin', plugins_url( 'admin.js', __FILE__ ), [ 'jquery', 'jquery-ui-sortable' ], '1.0.0', true );
	wp_enqueue_style( 'andre-admin', plugins_url( 'admin.css', __FILE__ ), [], '1.0.0' );
} );

function andre_project_box( $post ) {
	wp_nonce_field( 'andre_project', 'andre_project_nonce' );
	$v       = fn( $k ) => get_post_meta( $post->ID, $k, true );
	$gallery = array_filter( (array) $v( 'gallery' ) );
	$hero    = (int) $v( 'hero_image' );
	?>
	<div class="andre-box">
		<p class="andre-row">
			<label>Client<input type="text" name="andre[client]" value="<?php echo esc_attr( $v( 'client' ) ); ?>" placeholder="Volvo"></label>
			<label>Year<input type="number" name="andre[year]" value="<?php echo esc_attr( $v( 'year' ) ?: '' ); ?>" min="1990" max="2100" placeholder="<?php echo esc_attr( gmdate( 'Y' ) ); ?>"></label>
		</p>
		<p class="andre-row">
			<label>Role<input type="text" name="andre[role]" value="<?php echo esc_attr( $v( 'role' ) ); ?>" placeholder="Creative direction, design"></label>
			<label>Behance link<input type="url" name="andre[behance_url]" value="<?php echo esc_attr( $v( 'behance_url' ) ); ?>" placeholder="https://www.behance.net/gallery/…"></label>
		</p>
		<p>
			<label>Credits <span class="description">one per line, e.g. “Photography — Ana Silva”</span>
				<textarea name="andre[credits]" rows="3"><?php echo esc_textarea( $v( 'credits' ) ); ?></textarea></label>
		</p>
		<p>
			<label class="andre-check"><input type="checkbox" name="andre[featured]" value="1" <?php checked( (bool) $v( 'featured' ) ); ?>> Featured: show this project on the home page</label>
		</p>

		<h4>Hero image</h4>
		<p class="description">The big picture at the top of the project page. Wide and at least 1920 px. Empty = the featured image.</p>
		<div class="andre-hero" data-andre-hero>
			<input type="hidden" name="andre[hero_image]" value="<?php echo esc_attr( $hero ?: '' ); ?>">
			<div class="andre-hero__preview"><?php echo $hero ? wp_get_attachment_image( $hero, 'medium' ) : ''; ?></div>
			<button type="button" class="button" data-andre-hero-pick>Choose hero image</button>
			<button type="button" class="button-link-delete" data-andre-hero-clear <?php echo $hero ? '' : 'hidden'; ?>>Remove</button>
		</div>

		<h4>Gallery</h4>
		<p class="description">The pictures of the project, in order. Drag to reorder.</p>
		<div class="andre-gallery" data-andre-gallery>
			<input type="hidden" name="andre[gallery]" value="<?php echo esc_attr( implode( ',', $gallery ) ); ?>">
			<ul class="andre-gallery__list">
				<?php foreach ( $gallery as $id ) : ?>
					<li data-id="<?php echo (int) $id; ?>"><?php echo wp_get_attachment_image( $id, 'thumbnail' ); ?><button type="button" aria-label="Remove image">×</button></li>
				<?php endforeach; ?>
			</ul>
			<button type="button" class="button button-primary" data-andre-gallery-add>Add images</button>
		</div>
	</div>
	<?php
}

add_action( 'save_post_' . ANDRE_PT, function ( $post_id ) {
	if ( ! isset( $_POST['andre_project_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['andre_project_nonce'] ) ), 'andre_project' ) ) {
		return;
	}
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}
	if ( ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}
	$in = isset( $_POST['andre'] ) ? (array) wp_unslash( $_POST['andre'] ) : [];

	update_post_meta( $post_id, 'client', sanitize_text_field( $in['client'] ?? '' ) );
	update_post_meta( $post_id, 'year', absint( $in['year'] ?? 0 ) );
	update_post_meta( $post_id, 'role', sanitize_text_field( $in['role'] ?? '' ) );
	update_post_meta( $post_id, 'credits', sanitize_textarea_field( $in['credits'] ?? '' ) );
	update_post_meta( $post_id, 'behance_url', esc_url_raw( $in['behance_url'] ?? '' ) );
	update_post_meta( $post_id, 'featured', ! empty( $in['featured'] ) );
	update_post_meta( $post_id, 'hero_image', absint( $in['hero_image'] ?? 0 ) );
	$ids = array_values( array_filter( array_map( 'absint', explode( ',', (string) ( $in['gallery'] ?? '' ) ) ) ) );
	update_post_meta( $post_id, 'gallery', $ids );
} );

/* Admin list: thumbnail, client, year and a star for featured projects. */
add_filter( 'manage_' . ANDRE_PT . '_posts_columns', function ( $cols ) {
	return array_slice( $cols, 0, 1, true )
		+ [ 'andre_thumb' => '' ]
		+ array_slice( $cols, 1, 1, true )
		+ [ 'andre_client' => 'Client', 'andre_year' => 'Year', 'andre_featured' => 'Featured' ]
		+ array_slice( $cols, 2, null, true );
} );
add_action( 'manage_' . ANDRE_PT . '_posts_custom_column', function ( $col, $id ) {
	switch ( $col ) {
		case 'andre_thumb':
			echo get_the_post_thumbnail( $id, [ 64, 64 ], [ 'style' => 'width:64px;height:48px;object-fit:cover;border-radius:3px' ] );
			break;
		case 'andre_client':
			echo esc_html( get_post_meta( $id, 'client', true ) );
			break;
		case 'andre_year':
			echo esc_html( get_post_meta( $id, 'year', true ) ?: '' );
			break;
		case 'andre_featured':
			echo get_post_meta( $id, 'featured', true ) ? '★' : '';
			break;
	}
}, 10, 2 );

/* ------------------------------------------------------------------ */
/* Headless: the site lives in Next.js                                  */
/* ------------------------------------------------------------------ */

function andre_frontend_url( $path = '' ) {
	$base = defined( 'ANDRE_FRONTEND_URL' ) ? rtrim( ANDRE_FRONTEND_URL, '/' ) : '';
	return $base ? $base . $path : '';
}

// "View project" in wp-admin opens the real page on the Next.js site.
add_filter( 'post_type_link', function ( $link, $post ) {
	if ( ANDRE_PT === $post->post_type && 'publish' === $post->post_status && andre_frontend_url() ) {
		return andre_frontend_url( '/work/' . $post->post_name );
	}
	return $link;
}, 10, 2 );

// Anyone who lands on the WordPress theme is sent to the Next.js site.
add_action( 'template_redirect', function () {
	if ( is_admin() || wp_doing_ajax() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || is_preview() || ! andre_frontend_url() ) {
		return;
	}
	$path = wp_parse_url( $_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH ) ?: '/';
	wp_redirect( andre_frontend_url( $path ), 302 );
	exit;
} );

/* ------------------------------------------------------------------ */
/* Revalidation: the site updates seconds after André saves            */
/* ------------------------------------------------------------------ */

function andre_revalidate( $paths ) {
	if ( ! andre_frontend_url() || ! defined( 'ANDRE_REVALIDATE_SECRET' ) ) {
		return;
	}
	wp_remote_post( andre_frontend_url( '/api/revalidate' ), [
		'blocking' => false,
		'timeout'  => 3,
		'headers'  => [ 'Content-Type' => 'application/json', 'x-revalidate-secret' => ANDRE_REVALIDATE_SECRET ],
		'body'     => wp_json_encode( [ 'paths' => array_values( array_unique( $paths ) ) ] ),
	] );
}

add_action( 'transition_post_status', function ( $new, $old, $post ) {
	if ( ANDRE_PT !== $post->post_type || ( 'publish' !== $new && 'publish' !== $old ) ) {
		return;
	}
	andre_revalidate( [ '/', '/work', '/about', '/work/' . $post->post_name ] );
}, 10, 3 );

add_action( 'save_post_' . ANDRE_PT, function ( $id, $post ) {
	if ( 'publish' === $post->post_status && ! wp_is_post_revision( $id ) ) {
		andre_revalidate( [ '/', '/work', '/work/' . $post->post_name ] );
	}
}, 20, 2 );

add_action( 'update_option_' . ANDRE_OPT, fn() => andre_revalidate( [ '/', '/work', '/about' ] ) );
