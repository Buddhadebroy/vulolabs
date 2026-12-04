<?php
/**
 * Communications class file.
 *
 * @package CatalogX
 */

namespace CatalogX\Discovery;

use VuloLabs\Engagement\Engagement;

defined( 'ABSPATH' ) || exit;

/**
 * Prompts administrators to upgrade to VuloForm and VuloMail for form/email customization, if
 * they haven't installed them yet, through the shared Engagement Framework - same pattern as
 * Notifima\Discovery\Communications. CatalogX's own classes/Communications.php already has a
 * standalone VuloMail notice (its own admin_notices hook/AJAX/CSS); these are separate,
 * framework-routed ones. Both are 'operational' (no impression cap, no shared-slot competition),
 * so both can show together until each is resolved independently - installing one doesn't hide
 * the other's notice. Never installs or activates anything itself - each button only links to
 * WordPress's own plugin search/install screen, so the admin explicitly installs and activates
 * each plugin there themselves.
 *
 * @version     1.0.0
 * @package     CatalogX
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
	 * Announces VuloForm as the dedicated enquiry/quote form customization path. Shows by
	 * default ('operational' -- no impression cap) until it's installed and active; always
	 * dismissible by the admin in the meantime. The "Install"/"Activate" button links to
	 * WordPress's own plugin search/activate screen - the admin installs and activates it
	 * themselves from there, same as installing any other plugin.
	 */
	public function request_vuloform_upgrade_notice() {
		if ( ! is_admin() || class_exists( '\VuloForm\VuloForm' ) ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'    => 'notice',
				'id'      => 'catalogx_vuloform_announcement',
				'type'    => 'operational',
				'source'  => 'catalogx',
				'priority' => 100,
				'content' => array(
					'title'       => __( 'Customize Your Enquiry Forms with VuloForm!', 'catalogx' ),
					'description' => __( 'Want to collect the information that matters most to your business? Install and activate VuloForm to access advanced form fields and customize your CatalogX product enquiry forms to match your business requirements.', 'catalogx' ),
					'layout'      => 'card',
				),
				'actions' => array_filter(
					array(
						$this->plugin_action( '\VuloForm\VuloForm', 'vuloform/vuloform.php', 'vuloform', __( 'VuloForm', 'catalogx' ) ),
						array(
							'id'    => 'learn_more',
							'label' => __( 'Learn more', 'catalogx' ),
							'type'  => 'url',
							'url'   => 'https://wordpress.org/plugins/vuloform/',
						),
						array(
							'id'    => 'dismiss',
							'label' => __( 'Dismiss', 'catalogx' ),
							'type'  => 'dismiss',
						),
					)
				),
			)
		);
	}

	/**
	 * Announces VuloMail as the dedicated email customization path. Shows by default
	 * ('operational' -- no impression cap) until it's installed and active; always dismissible
	 * by the admin in the meantime. Same pattern as Notifima's own VuloMail announcement. The
	 * "Install"/"Activate" button links to WordPress's own plugin search/activate screen - the
	 * admin installs and activates it themselves from there.
	 */
	public function request_vulomail_upgrade_notice() {
		if ( ! is_admin() || class_exists( '\VuloMail\VuloMail' ) ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'    => 'notice',
				'id'      => 'catalogx_vulomail_announcement',
				'type'    => 'operational',
				'source'  => 'catalogx',
				'priority' => 100,
				'content' => array(
					'title'       => __( 'Personalize Your Enquiry Emails with VuloMail!', 'catalogx' ),
					'description' => __( 'Make every enquiry email reflect your brand! Install and activate VuloMail to customize email templates and create a consistent, professional communication experience for your customers.', 'catalogx' ),
					'layout'      => 'card',
				),
				'actions' => array_filter(
					array(
						$this->plugin_action( '\VuloMail\VuloMail', 'vulomail/vulomail.php', 'vulomail', __( 'VuloMail', 'catalogx' ) ),
						array(
							'id'    => 'learn_more',
							'label' => __( 'Learn more', 'catalogx' ),
							'type'  => 'url',
							'url'   => 'https://wordpress.org/plugins/vulomail/',
						),
						array(
							'id'    => 'dismiss',
							'label' => __( 'Dismiss', 'catalogx' ),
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
				'label' => sprintf( __( 'Activate %s', 'catalogx' ), $label ),
				'type'  => 'url',
				'url'   => wp_nonce_url( admin_url( 'plugins.php?action=activate&plugin=' . $plugin_file ), 'activate-plugin_' . $plugin_file ),
			);
		}

		return array(
			'id'    => 'install_' . $slug,
			/* translators: %s: Plugin name. */
			'label' => sprintf( __( 'Install %s', 'catalogx' ), $label ),
			'type'  => 'url',
			'url'   => admin_url( 'plugin-install.php?s=' . $slug . '&tab=search&type=term' ),
		);
	}

}
