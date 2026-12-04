<?php
/**
 * Projects → Site settings: the words of the home and about pages, the contacts and the client list.
 * Served to Next.js at GET /wp-json/andre/v1/site.
 */

defined( 'ABSPATH' ) || exit;

function andre_site_fields() {
	return [
		'home'    => [
			'title'  => 'Home page',
			'fields' => [
				'headline'         => [ 'Headline', 'text', 'Creative direction in Lisbon' ],
				'intro'            => [ 'Intro', 'textarea', 'André Batista is a designer and creative director. Since 2010 he has drawn identities, campaigns, events and stands for Volvo, Decathlon, Time Out, Montepio and TVCine.' ],
				'hero_project'     => [ 'Hero project (its hero image fills the first screen)', 'project', '' ],
				'statement'        => [ 'Statement (12 to 40 words)', 'textarea', 'One idea for each brief, carried from the logo to the poster, the stand and the room people walk into.' ],
				'statement_accent' => [ 'Statement: the word in colour', 'text', 'room' ],
			],
		],
		'about'   => [
			'title'  => 'About page',
			'fields' => [
				'about'      => [ 'About text', 'editor', '<p>André Batista is a designer and creative director based in Lisbon. Since 2010 he has worked on brand identities, advertising campaigns, events and retail spaces, and on product design.</p><p>He is a designer at Wmk, Portugal.</p>' ],
				'portrait'   => [ 'Portrait', 'image', '' ],
				'experience' => [ 'Experience (one per line: Role | Company | Years)', 'textarea', "Designer | Wmk, Portugal | Today" ],
				'clients'    => [ 'Clients (one per line)', 'textarea', "Montepio\nAssociação Mutualista\nTVCine & Séries\nCUF\nLusitania Seguros\nLG\nJosé de Mello Saúde\nVolvo\nDecathlon\nSAGIES\nDanCake\nO Boticário\nTime Out\nNOS\nDelta\nMEO\nCompal Veggie\nPT" ],
			],
		],
		'contact' => [
			'title'  => 'Contact',
			'fields' => [
				'email'        => [ 'Email', 'email', 'andrefhbatista@gmail.com' ],
				'location'     => [ 'Location', 'text', 'Lisbon, Portugal' ],
				'availability' => [ 'Availability line (optional)', 'text', '' ],
				'behance'      => [ 'Behance', 'url', 'https://www.behance.net/andrebatista' ],
				'instagram'    => [ 'Instagram', 'url', '' ],
				'linkedin'     => [ 'LinkedIn', 'url', '' ],
			],
		],
	];
}

function andre_site_defaults() {
	$out = [];
	foreach ( andre_site_fields() as $group ) {
		foreach ( $group['fields'] as $key => $f ) {
			$out[ $key ] = $f[2];
		}
	}
	return $out;
}

function andre_site_get() {
	return wp_parse_args( (array) get_option( ANDRE_OPT, [] ), andre_site_defaults() );
}

add_action( 'admin_menu', function () {
	add_submenu_page( 'edit.php?post_type=' . ANDRE_PT, 'Site settings', 'Site settings', 'edit_pages', 'andre-site', 'andre_site_page' );
} );

add_action( 'admin_init', function () {
	register_setting( 'andre_site', ANDRE_OPT, [
		'type'              => 'array',
		'sanitize_callback' => function ( $in ) {
			$out = [];
			foreach ( andre_site_fields() as $group ) {
				foreach ( $group['fields'] as $key => $f ) {
					$val = $in[ $key ] ?? '';
					switch ( $f[1] ) {
						case 'textarea':
							$out[ $key ] = sanitize_textarea_field( $val );
							break;
						case 'editor':
							$out[ $key ] = wp_kses_post( $val );
							break;
						case 'email':
							$out[ $key ] = sanitize_email( $val );
							break;
						case 'url':
							$out[ $key ] = esc_url_raw( $val );
							break;
						case 'project':
						case 'image':
							$out[ $key ] = absint( $val );
							break;
						default:
							$out[ $key ] = sanitize_text_field( $val );
					}
				}
			}
			return $out;
		},
	] );
} );

function andre_site_page() {
	$site = andre_site_get();
	wp_enqueue_media();
	?>
	<div class="wrap">
		<h1>Site settings</h1>
		<p>These words appear on the website. Save, and the site updates within a few seconds.</p>
		<form method="post" action="options.php">
			<?php settings_fields( 'andre_site' ); ?>
			<?php foreach ( andre_site_fields() as $group ) : ?>
				<h2 class="title"><?php echo esc_html( $group['title'] ); ?></h2>
				<table class="form-table" role="presentation">
					<?php
					foreach ( $group['fields'] as $key => $f ) :
						[ $label, $type ] = $f;
						$name  = ANDRE_OPT . '[' . $key . ']';
						$value = $site[ $key ];
						?>
						<tr>
							<th scope="row"><label for="andre-<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $label ); ?></label></th>
							<td>
								<?php if ( 'textarea' === $type ) : ?>
									<textarea id="andre-<?php echo esc_attr( $key ); ?>" name="<?php echo esc_attr( $name ); ?>" rows="5" class="large-text"><?php echo esc_textarea( $value ); ?></textarea>
								<?php elseif ( 'editor' === $type ) : ?>
									<?php wp_editor( $value, 'andre-' . $key, [ 'textarea_name' => $name, 'textarea_rows' => 8, 'media_buttons' => false ] ); ?>
								<?php elseif ( 'project' === $type ) : ?>
									<select id="andre-<?php echo esc_attr( $key ); ?>" name="<?php echo esc_attr( $name ); ?>">
										<option value="">The first featured project</option>
										<?php foreach ( get_posts( [ 'post_type' => ANDRE_PT, 'numberposts' => -1, 'orderby' => 'menu_order title', 'order' => 'ASC' ] ) as $p ) : ?>
											<option value="<?php echo (int) $p->ID; ?>" <?php selected( (int) $value, $p->ID ); ?>><?php echo esc_html( get_the_title( $p ) ); ?></option>
										<?php endforeach; ?>
									</select>
								<?php elseif ( 'image' === $type ) : ?>
									<div data-andre-hero>
										<input type="hidden" name="<?php echo esc_attr( $name ); ?>" value="<?php echo esc_attr( $value ?: '' ); ?>">
										<div class="andre-hero__preview"><?php echo $value ? wp_get_attachment_image( (int) $value, 'medium' ) : ''; ?></div>
										<button type="button" class="button" data-andre-hero-pick>Choose image</button>
										<button type="button" class="button-link-delete" data-andre-hero-clear <?php echo $value ? '' : 'hidden'; ?>>Remove</button>
									</div>
								<?php else : ?>
									<input id="andre-<?php echo esc_attr( $key ); ?>" type="<?php echo esc_attr( $type ); ?>" name="<?php echo esc_attr( $name ); ?>" value="<?php echo esc_attr( $value ); ?>" class="regular-text">
								<?php endif; ?>
							</td>
						</tr>
					<?php endforeach; ?>
				</table>
			<?php endforeach; ?>
			<?php submit_button( 'Save settings' ); ?>
		</form>
	</div>
	<script>
	jQuery(function ($) {
		$('[data-andre-hero]').each(function () {
			var box = $(this), input = box.find('input'), preview = box.find('.andre-hero__preview'), clear = box.find('[data-andre-hero-clear]');
			box.find('[data-andre-hero-pick]').on('click', function () {
				var frame = wp.media({ title: 'Choose image', multiple: false, library: { type: 'image' } });
				frame.on('select', function () {
					var a = frame.state().get('selection').first().toJSON();
					input.val(a.id);
					preview.html('<img src="' + ((a.sizes && a.sizes.medium) ? a.sizes.medium.url : a.url) + '" alt="" style="max-width:300px;height:auto">');
					clear.prop('hidden', false);
				});
				frame.open();
			});
			clear.on('click', function () { input.val(''); preview.empty(); clear.prop('hidden', true); });
		});
	});
	</script>
	<?php
}

add_action( 'rest_api_init', function () {
	register_rest_route( 'andre/v1', '/site', [
		'methods'             => 'GET',
		'permission_callback' => '__return_true',
		'callback'            => function () {
			$s     = andre_site_get();
			$lines = fn( $text ) => array_values( array_filter( array_map( 'trim', explode( "\n", (string) $text ) ) ) );
			$hero  = (int) $s['hero_project'];
			return [
				'headline'        => $s['headline'],
				'intro'           => $s['intro'],
				'heroProject'     => $hero ? get_post_field( 'post_name', $hero ) : null,
				'statement'       => $s['statement'],
				'statementAccent' => $s['statement_accent'],
				'aboutHtml'       => wpautop( $s['about'] ),
				'portrait'        => andre_image( (int) $s['portrait'] ),
				'experience'      => array_map( function ( $line ) {
					$p = array_map( 'trim', explode( '|', $line ) );
					return [ 'role' => $p[0] ?? '', 'company' => $p[1] ?? '', 'years' => $p[2] ?? '' ];
				}, $lines( $s['experience'] ) ),
				'clients'         => $lines( $s['clients'] ),
				'email'           => $s['email'],
				'location'        => $s['location'],
				'availability'    => $s['availability'],
				'behance'         => $s['behance'],
				'instagram'       => $s['instagram'],
				'linkedin'        => $s['linkedin'],
			];
		},
	] );
} );
