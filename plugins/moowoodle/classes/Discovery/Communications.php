<?php
/**
 * Communications class file.
 *
 * @package MooWoodle
 */

namespace MooWoodle\Discovery;

use MooWoodle\Util;
use VuloLabs\Engagement\Engagement;

defined( 'ABSPATH' ) || exit;

/**
 * All of MooWoodle's admin notices, served through the shared Engagement Framework - same
 * pattern as Notifima\Discovery\Communications. This replaces the plugin's previous bespoke
 * classes/Communications.php (its own admin_notices hook/AJAX/CSS/JS), so every notice now goes
 * through the framework's queue/dismiss/telemetry plumbing instead of duplicating it.
 *
 * Priority order (only the single highest-priority eligible item renders per page load, see
 * Notices::render()): the VuloMail email-customization announcement (100) and promotion (95)
 * both outrank the telemetry consent prompt (which only wins when no eligible notice has
 * priority > 90), which in turn is checked before the lower-priority pro-update/unsupported-
 * extension notices (70/60) - so VuloMail is offered first, then telemetry consent, then
 * everything else, exactly in that order across visits.
 *
 * @version     1.0.0
 * @package     MooWoodle
 */
class Communications {

	/**
	 * Requests all of MooWoodle's admin notices from the shared framework, if available.
	 */
	public function __construct() {
		if ( ! class_exists( Engagement::class ) ) {
			return;
		}

		add_action( 'init', array( $this, 'request_email_customization_notice' ) );
		add_action( 'init', array( $this, 'request_pro_update_notice' ) );
		add_action( 'init', array( $this, 'request_unsupported_extension_notice' ) );
	}

	/**
	 * Announces VuloMail as the dedicated email customization path. Shows by default
	 * ('operational' -- no impression cap) until it's installed and active; always dismissible
	 * by the admin in the meantime. Same pattern as Notifima's/CatalogX's own announcement
	 * notice, minus the VuloForm half - MooWoodle has no form to migrate, only the enrollment
	 * email template VuloMail integrates with (classes/Integrations/VuloMail/Templates.php).
	 * Never installs or activates anything itself - the "Install VuloMail" button links to
	 * WordPress's own plugin search screen, so the admin installs and activates it themselves.
	 */
	public function request_email_customization_notice() {
		if ( ! is_admin() || class_exists( '\VuloMail\VuloMail' ) ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'    => 'notice',
				'id'      => 'moowoodle_vulomail_email_customization_announcement',
				'type'    => 'operational',
				'source'  => 'moowoodle',
				'priority' => 100,
				'content' => array(
					'title'       => __( '🎉 Customize your enrollment emails with VuloMail!', 'moowoodle' ),
					'description' => __( 'All email customizations are supported through VuloMail, a dedicated, completely free plugin for customizing your email templates.', 'moowoodle' ),
					'closing'     => __( 'Ready to upgrade your customization experience? Install VuloMail to edit the enrollment email MooWoodle sends - no code needed!', 'moowoodle' ),
					'layout'      => 'card',
				),
				'actions' => array_filter(
					array(
						$this->plugin_action( '\VuloMail\VuloMail', 'vulomail/vulomail.php', 'vulomail', __( 'VuloMail', 'moowoodle' ) ),
						array(
							'id'    => 'learn_more',
							'label' => __( 'Learn more', 'moowoodle' ),
							'type'  => 'url',
							'url'   => 'https://wordpress.org/plugins/vulomail/',
						),
						array(
							'id'    => 'dismiss',
							'label' => __( 'Dismiss', 'moowoodle' ),
							'type'  => 'dismiss',
						),
					)
				),
			)
		);
	}

	/**
	 * Builds this notice's action for the companion plugin, reflecting its actual state: not
	 * present at all -> links to WordPress's own plugin search screen ("Install X"); present but
	 * inactive -> the exact nonced link WordPress's own Plugins list uses for its "Activate"
	 * action ("Activate X"), so clicking it goes through WordPress's standard activation handler,
	 * not any code of ours; already active -> no action (null). Never installs or activates
	 * anything itself in either case.
	 *
	 * @param string $class       Fully-qualified main class, e.g. '\VuloMail\VuloMail'.
	 * @param string $plugin_file Plugin basename, e.g. 'vulomail/vulomail.php'.
	 * @param string $slug        Plugin slug, used for the install-search URL.
	 * @param string $label       Plugin display name, e.g. 'VuloMail'.
	 * @return array|null
	 */
	private function plugin_action( $class, $plugin_file, $slug, $label ) {
		if ( class_exists( $class ) ) {
			return null;
		}

		require_once ABSPATH . 'wp-admin/includes/plugin.php';

		if ( array_key_exists( $plugin_file, get_plugins() ) ) {
			return array(
				'id'    => 'activate_' . $slug,
				/* translators: %s: Plugin name. */
				'label' => sprintf( __( 'Activate %s', 'moowoodle' ), $label ),
				'type'  => 'url',
				'url'   => wp_nonce_url( admin_url( 'plugins.php?action=activate&plugin=' . $plugin_file ), 'activate-plugin_' . $plugin_file ),
			);
		}

		return array(
			'id'    => 'install_' . $slug,
			/* translators: %s: Plugin name. */
			'label' => sprintf( __( 'Install %s', 'moowoodle' ), $label ),
			'type'  => 'url',
			'url'   => admin_url( 'plugin-install.php?s=' . $slug . '&tab=search&type=term' ),
		);
	}

	/**
	 * Reminds administrators to keep MooWoodle Pro updated - an outdated version may cause
	 * unexpected student unenrollment. `operational` type -- no impression cap, shown every
	 * eligible load until the admin dismisses it. Lowest priority of MooWoodle's own notices, so
	 * it only surfaces once the VuloMail promotion and telemetry consent have been resolved.
	 */
	public function request_pro_update_notice() {
		if ( ! is_admin() || ! Util::is_khali_dabba() ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'    => 'notice',
				'id'      => 'moowoodle_pro_update_reminder',
				'type'    => 'operational',
				'source'  => 'moowoodle',
				'priority' => 60,
				'content' => array(
					'title'       => __( 'Important: Ensure MooWoodle Pro Is Up to Date!', 'moowoodle' ),
					'description' => __( 'Please ensure that you are using the latest version of MooWoodle Pro. Using an outdated version may cause unexpected student unenrollment. Keeping MooWoodle Pro updated helps prevent such issues.', 'moowoodle' ),
					'layout'      => 'card',
				),
				'actions' => array(
					array(
						'id'    => 'dismiss',
						'label' => __( 'Dismiss', 'moowoodle' ),
						'type'  => 'dismiss',
					),
				),
			)
		);
	}

	/**
	 * Warns free-version admins that an active WooCommerce extension (Subscriptions, Product
	 * Bundles) is only supported in MooWoodle Pro. `immediate: true` since this is a correctness
	 * warning about the current cart/catalog setup, not a promotion that should wait its turn --
	 * still ranks below the VuloMail promotion so that one is offered first.
	 */
	public function request_unsupported_extension_notice() {
		if ( ! is_admin() || Util::is_khali_dabba() ) {
			return;
		}

		$restricted_extensions = array(
			'woocommerce-subscriptions/woocommerce-subscriptions.php'     => 'WooCommerce Subscription',
			'woocommerce-product-bundles/woocommerce-product-bundles.php' => 'WooCommerce Product Bundles',
		);

		$active_plugins = (array) get_option( 'active_plugins', array() );
		if ( is_multisite() ) {
			$network_plugins = array_keys( (array) get_site_option( 'active_sitewide_plugins', array() ) );
			$active_plugins  = array_unique( array_merge( $active_plugins, $network_plugins ) );
		}

		$active_pro_only_extensions = array();
		foreach ( $restricted_extensions as $plugin_file => $plugin_name ) {
			if ( in_array( $plugin_file, $active_plugins, true ) ) {
				$active_pro_only_extensions[] = $plugin_name;
			}
		}

		if ( empty( $active_pro_only_extensions ) ) {
			return;
		}

		$description = sprintf(
			/* translators: %s: Plugin names */
			_n(
				'%s is supported only in MooWoodle Pro.',
				'%s are supported only in MooWoodle Pro.',
				count( $active_pro_only_extensions ),
				'moowoodle'
			),
			implode( ', ', $active_pro_only_extensions )
		);

		Engagement::instance()->notices->request(
			array(
				'kind'      => 'notice',
				'id'        => 'moowoodle_unsupported_extension',
				'type'      => 'operational',
				'source'    => 'moowoodle',
				'priority'  => 70,
				'immediate' => true,
				'content'   => array(
					'title'       => '',
					'description' => $description,
					'layout'      => 'inline',
				),
				'actions'   => array(
					array(
						'id'    => 'upgrade',
						'label' => __( 'Upgrade to MooWoodle Pro', 'moowoodle' ),
						'type'  => 'url',
						'url'   => MOOWOODLE_PRO_SHOP_URL,
					),
					array(
						'id'    => 'dismiss',
						'label' => __( 'Dismiss', 'moowoodle' ),
						'type'  => 'dismiss',
					),
				),
			)
		);
	}
}
