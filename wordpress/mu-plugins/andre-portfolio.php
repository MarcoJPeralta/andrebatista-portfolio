<?php
/**
 * Plugin Name: André Batista Portfolio (headless)
 * Description: Projects, disciplines, site settings and the Behance import for the Next.js site. Loader for the andre-portfolio/ folder.
 * Version: 1.0.0
 *
 * mu-plugins only loads PHP files that sit directly in the folder, so this file loads the rest.
 */

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/andre-portfolio/plugin.php';
