<?php
/**
 * Communications class file.
 *
 * @package MultiVendorX
 */

namespace MultiVendorX\Discovery;

use VuloLabs\Engagement\Engagement;

defined( 'ABSPATH' ) || exit;

/**
 * Prompts administrators to upgrade to VuloForm and VuloMail for form/email customization, if
 * they haven't installed them yet, through the shared Engagement Framework - same pattern as
 * CatalogX's/Notifima's own Discovery\Communications. Both are 'operational' (no impression cap,
 * no shared-slot competition), so both can show together until each is resolved independently -
 * installing one doesn't hide the other's notice. Never installs or activates anything itself -
 * each button only links to WordPress's own plugin search/install screen, so the admin explicitly
 * installs and activates each plugin there themselves.
 *
 * @package MultiVendorX
 */
class Communications {

	/**
	 * Requests the VuloForm/VuloMail upgrade notices from the shared framework, if available.
	 */
	public function __construct() {
		if ( ! class_exists( Engagement::class ) ) {
			return;
		}

		add_action( 'init', array( $this, 'request_vuloform_upgrade_notice' ) );
		add_action( 'init', array( $this, 'request_vulomail_upgrade_notice' ) );
	}

	/**
	 * Announces VuloForm as the dedicated registration-form customization path. Shows by default
	 * ('operational' -- no impression cap) until it's installed and active; always dismissible by
	 * the admin in the meantime. The "Install"/"Activate" button links to WordPress's own plugin
	 * search/activate screen - the admin installs and activates it themselves from there.
	 */
	public function request_vuloform_upgrade_notice() {
		if ( ! is_admin() || class_exists( '\VuloForm\VuloForm' ) ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'     => 'notice',
				'id'       => 'multivendorx_vuloform_announcement',
				'type'     => 'operational',
				'source'   => 'multivendorx',
				'priority' => 100,
				'content'  => array(
					'title'       => __( 'Customize Your Registration Forms with VuloForm!', 'multivendorx' ),
					'description' => __( 'Want more flexibility in your marketplace registration? Install and activate VuloForm to access advanced form fields and create customized seller registration forms that fit your business needs.', 'multivendorx' ),
				),
				'actions'  => array_filter(
					array(
						$this->plugin_action( '\VuloForm\VuloForm', 'vuloform/vuloform.php', 'vuloform', __( 'VuloForm', 'multivendorx' ) ),
						array(
							'id'    => 'learn_more',
							'label' => __( 'Learn more', 'multivendorx' ),
							'type'  => 'url',
							'url'   => 'https://wordpress.org/plugins/vuloform/',
						),
						array(
							'id'    => 'dismiss',
							'label' => __( 'Dismiss', 'multivendorx' ),
							'type'  => 'dismiss',
						),
					)
				),
			)
		);
	}

	/**
	 * Announces VuloMail as the dedicated email customization path. Shows by default
	 * ('operational' -- no impression cap) until it's installed and active; always dismissible by
	 * the admin in the meantime. The "Install"/"Activate" button links to WordPress's own plugin
	 * search/activate screen - the admin installs and activates it themselves from there.
	 */
	public function request_vulomail_upgrade_notice() {
		if ( ! is_admin() || class_exists( '\VuloMail\VuloMail' ) ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'     => 'notice',
				'id'       => 'multivendorx_vulomail_announcement',
				'type'     => 'operational',
				'source'   => 'multivendorx',
				'priority' => 100,
				'content'  => array(
					'title'       => __( 'Personalize Your Marketplace Emails with VuloMail!', 'multivendorx' ),
					'description' => __( 'Make your email notifications reflect your brand! Install and activate VuloMail to customize email templates and tailor your marketplace communication to your business needs.', 'multivendorx' ),
				),
				'actions'  => array_filter(
					array(
						$this->plugin_action( '\VuloMail\VuloMail', 'vulomail/vulomail.php', 'vulomail', __( 'VuloMail', 'multivendorx' ) ),
						array(
							'id'    => 'learn_more',
							'label' => __( 'Learn more', 'multivendorx' ),
							'type'  => 'url',
							'url'   => 'https://wordpress.org/plugins/vulomail/',
						),
						array(
							'id'    => 'dismiss',
							'label' => __( 'Dismiss', 'multivendorx' ),
							'type'  => 'dismiss',
						),
					)
				),
			)
		);
	}

	/**
	 * Builds this notice's action for one companion plugin, reflecting its actual state: not
	 * present at all -> links to WordPress's own plugin search screen ("Install X"); present but
	 * inactive -> the exact nonced link WordPress's own Plugins list uses for its "Activate"
	 * action ("Activate X"), so clicking it goes through WordPress's standard activation handler,
	 * not any code of ours; already active -> no action (null). Never installs or activates
	 * anything itself in either case.
	 *
	 * @param string $class       Fully-qualified main class, e.g. '\VuloForm\VuloForm'.
	 * @param string $plugin_file Plugin basename, e.g. 'vuloform/vuloform.php'.
	 * @param string $slug        Plugin slug, used for the install-search URL.
	 * @param string $label       Plugin display name, e.g. 'VuloForm'.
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
				'label' => sprintf( __( 'Activate %s', 'multivendorx' ), $label ),
				'type'  => 'url',
				'url'   => wp_nonce_url( admin_url( 'plugins.php?action=activate&plugin=' . $plugin_file ), 'activate-plugin_' . $plugin_file ),
			);
		}

		return array(
			'id'    => 'install_' . $slug,
			/* translators: %s: Plugin name. */
			'label' => sprintf( __( 'Install %s', 'multivendorx' ), $label ),
			'type'  => 'url',
			'url'   => admin_url( 'plugin-install.php?s=' . $slug . '&tab=search&type=term' ),
		);
	}

}
