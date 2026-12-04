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
 * Promotes VuloForm/VuloMail to administrators who haven't installed them yet, through the
 * shared Engagement Framework - same pattern as CatalogX's/Notifima's own Discovery\Communications.
 * Never installs or activates anything itself - each button only links to WordPress's own
 * plugin search/install screen, so the admin explicitly installs and activates each plugin
 * there themselves.
 *
 * @package MultiVendorX
 */
class Communications {

	/**
	 * Requests the VuloForm/VuloMail promotion notice from the shared framework, if available.
	 */
	public function __construct() {
		if ( ! class_exists( Engagement::class ) ) {
			return;
		}

		add_action( 'init', array( $this, 'request_form_email_customization_notice' ) );
	}

	/**
	 * Announces VuloForm/VuloMail as the dedicated form/email customization path. Shows by
	 * default ('operational' -- no impression cap) until both are installed and active; always
	 * dismissible by the admin in the meantime. Each "Install" button links to WordPress's own
	 * plugin search screen for that plugin - the admin installs and activates it themselves from
	 * there, same as installing any other plugin.
	 */
	public function request_form_email_customization_notice() {
		if ( ! is_admin() ) {
			return;
		}

		if ( class_exists( '\VuloForm\VuloForm' ) && class_exists( '\VuloMail\VuloMail' ) ) {
			return;
		}

		$actions = array();

		$vuloform_action = $this->plugin_action( '\VuloForm\VuloForm', 'vuloform/vuloform.php', 'vuloform', __( 'VuloForm', 'multivendorx' ) );
		if ( $vuloform_action ) {
			$actions[] = $vuloform_action;
		}

		$vulomail_action = $this->plugin_action( '\VuloMail\VuloMail', 'vulomail/vulomail.php', 'vulomail', __( 'VuloMail', 'multivendorx' ) );
		if ( $vulomail_action ) {
			$actions[] = $vulomail_action;
		}

		$actions[] = array(
			'id'    => 'learn_more',
			'label' => __( 'Learn more', 'multivendorx' ),
			'type'  => 'url',
			'url'   => 'https://wordpress.org/plugins/vulomail/',
		);

		$actions[] = array(
			'id'    => 'dismiss',
			'label' => __( 'Dismiss', 'multivendorx' ),
			'type'  => 'dismiss',
		);

		Engagement::instance()->notices->request(
			array(
				'kind'     => 'notice',
				'id'       => 'multivendorx_vuloform_vulomail_5_1_0_announcement',
				'type'     => 'operational',
				'source'   => 'multivendorx',
				'priority' => 100,
				'content'  => array(
					'title'       => __( '🎉 Introducing dedicated form & email customization in MultiVendorX 5.1.0!', 'multivendorx' ),
					'description' => __( 'From version 5.1.0 onwards, all form and email customizations are supported through two dedicated, completely free plugins:', 'multivendorx' ),
					'items'       => array(
						__( 'VuloForm – Customize your vendor registration forms and other forms.', 'multivendorx' ),
						__( 'VuloMail – Customize your email templates.', 'multivendorx' ),
					),
					'closing'     => __( 'Ready to upgrade your customization experience? Install both plugins, and your existing MultiVendorX custom form configurations will be migrated automatically. No manual migration required!', 'multivendorx' ),
					'layout'      => 'card',
				),
				'actions'  => $actions,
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
