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

		if ( ! class_exists( '\VuloForm\VuloForm' ) ) {
			$actions[] = array(
				'id'    => 'install_vuloform',
				'label' => __( 'Install VuloForm', 'multivendorx' ),
				'type'  => 'url',
				'url'   => admin_url( 'plugin-install.php?s=vuloform&tab=search&type=term' ),
			);
		}

		if ( ! class_exists( '\VuloMail\VuloMail' ) ) {
			$actions[] = array(
				'id'    => 'install_vulomail',
				'label' => __( 'Install VuloMail', 'multivendorx' ),
				'type'  => 'url',
				'url'   => admin_url( 'plugin-install.php?s=vulomail&tab=search&type=term' ),
			);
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
					'description' => __( 'From version 5.1.0 onwards, all form and email customizations are supported through two dedicated, completely free plugins: VuloForm to customize your vendor registration forms and other forms, and VuloMail to customize your email templates. Install each from the links below - your existing custom form configurations are migrated automatically once they are active, no manual migration required.', 'multivendorx' ),
					'layout'      => 'card',
				),
				'actions'  => $actions,
			)
		);
	}

}
