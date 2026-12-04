<?php
/**
 * Communications class file.
 *
 * @package Notifima
 */

namespace Notifima\Discovery;

use VuloLabs\Engagement\Engagement;

defined( 'ABSPATH' ) || exit;

/**
 * Promotes VuloForm/VuloMail to administrators who haven't installed them yet. Never installs
 * or activates anything itself - each button only links to WordPress's own plugin search/install
 * screen, so the admin explicitly installs and activates each plugin there themselves.
 *
 * @version     3.1.9
 * @package     Notifima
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

		// TEMPORARY -- sample `immediate` notice to compare against the existing queued
		// (onboarding campaign) notice, remove before release.
		add_action( 'init', array( $this, 'request_sample_immediate_notice' ) );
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
				'label' => __( 'Install VuloForm', 'notifima' ),
				'type'  => 'url',
				'url'   => admin_url( 'plugin-install.php?s=vuloform&tab=search&type=term' ),
			);
		}

		if ( ! class_exists( '\VuloMail\VuloMail' ) ) {
			$actions[] = array(
				'id'    => 'install_vulomail',
				'label' => __( 'Install VuloMail', 'notifima' ),
				'type'  => 'url',
				'url'   => admin_url( 'plugin-install.php?s=vulomail&tab=search&type=term' ),
			);
		}

		$actions[] = array(
			'id'    => 'learn_more',
			'label' => __( 'Learn more', 'notifima' ),
			'type'  => 'url',
			'url'   => 'https://wordpress.org/plugins/vulomail/',
		);

		$actions[] = array(
			'id'    => 'dismiss',
			'label' => __( 'Dismiss', 'notifima' ),
			'type'  => 'dismiss',
		);

		Engagement::instance()->notices->request(
			array(
				'kind'    => 'notice',
				'id'      => 'notifima_vuloform_vulomail_3_2_0_announcement',
				'type'    => 'operational',
				'source'  => 'notifima',
				'priority' => 100,
				'content' => array(
					'title'       => __( '🎉 Introducing dedicated form & email customization in Notifima 3.2.0!', 'notifima' ),
					'description' => __( 'From version 3.2.0 onwards, all form and email customizations are supported through two dedicated, completely free plugins: VuloForm to customize your subscription forms, and VuloMail to customize your email templates. Install each from the links below - your existing custom form configurations are migrated automatically once they are active, no manual migration required.', 'notifima' ),
					'layout'      => 'card',
				),
				'actions' => $actions,
			)
		);
	}

	/**
	 * TEMPORARY -- sample notice with `immediate: true`, to compare against the existing
	 * queued/capped onboarding campaign notice (register_campaigns() in EngagementProvider).
	 * Should keep showing even while that campaign notice is also eligible, proving `immediate`
	 * bypasses both the frequency cap and the one-promotional-notice display cap.
	 */
	public function request_sample_immediate_notice() {
		if ( ! is_admin() ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'      => 'notice',
				'id'        => 'notifima_sample_immediate_notice',
				'type'      => 'product_discovery',
				'source'    => 'notifima',
				'priority'  => 50,
				'immediate' => true,
				'content'   => array(
					'title'       => '[TEST] Immediate sample notice',
					'description' => 'This notice has immediate: true -- it should always render ahead of the queued onboarding campaign notice, even while that one is also eligible.',
					'layout'      => 'card',
				),
				'actions'   => array(
					array(
						'id'    => 'dismiss',
						'label' => __( 'Dismiss', 'notifima' ),
						'type'  => 'dismiss',
					),
				),
			)
		);
	}

}
