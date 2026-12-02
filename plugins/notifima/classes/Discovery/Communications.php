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
 * Promotes VuloMail to administrators who haven't installed it yet.
 *
 * @version     3.1.9
 * @package     Notifima
 */
class Communications {

	/**
	 * Requests the VuloMail promotion notice from the shared framework, if available.
	 */
	public function __construct() {
		if ( ! class_exists( Engagement::class ) ) {
			return;
		}

		add_action( 'init', array( $this, 'request_vulomail_notice' ) );
		add_action( 'init', array( $this, 'request_form_email_customization_notice' ) );
	}

	/**
	 * Request the VuloMail promotion notice. Manager handles whether it's actually
	 * eligible to show right now (not dismissed, within frequency/cooldown) - this just
	 * supplies content and the one real precondition (VuloMail not already active).
	 */
	public function request_vulomail_notice() {
		if ( ! is_admin() || Engagement::is_plugin_active( 'vulomail/vulomail.php' ) ) {
			return;
		}

		$install_url = wp_nonce_url( self_admin_url( 'update.php?action=install-plugin&plugin=vulomail' ), 'install-plugin_vulomail' );

		Engagement::instance()->notices->request(
			array(
				'kind'      => 'notice',
				'id'        => 'notifima_vulomail_promotion',
				'type'      => 'product_discovery',
				'source'    => 'notifima',
				'priority'  => 80,
				'content'   => array(
					'title'       => __( 'Know which restock emails actually landed', 'notifima' ),
					'description' => __( 'Notifima sends the back-in-stock alert, but it doesn\'t keep a record of it. Install VuloMail to see the delivery status, content and history of every notification Notifima sends.', 'notifima' ),
					'layout'      => 'card',
				),
				'actions'   => array(
					array(
						'id'    => 'install',
						'label' => __( 'Install VuloMail for free', 'notifima' ),
						'type'  => 'url',
						'url'   => $install_url,
					),
					array(
						'id'    => 'learn_more',
						'label' => __( 'See what it adds', 'notifima' ),
						'type'  => 'url',
						'url'   => 'https://vulomail.com/',
					),
					array(
						'id'    => 'dismiss',
						'label' => __( 'Dismiss', 'notifima' ),
						'type'  => 'dismiss',
					),
				),
				'frequency' => array(
					'max_impressions' => 2,
					'cooldown_days'   => 365,
				),
			)
		);
	}

	/**
	 * Announces VuloForm/VuloMail as the dedicated form/email customization path.
	 */
	public function request_form_email_customization_notice() {
		if ( ! is_admin() ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'      => 'notice',
				'id'        => 'notifima_vuloform_vulomail_3_2_0_announcement',
				'type'      => 'product_discovery',
				'source'    => 'notifima',
				'priority'  => 100,
				'content'   => array(
					'title'       => __( '🎉 Introducing dedicated form & email customization in Notifima 3.2.0!', 'notifima' ),
					'description' => __( 'From version 3.2.0 onwards, all form and email customizations are supported through two dedicated, completely free plugins: VuloForm to customize your subscription forms, and VuloMail to customize your email templates. Install both and your existing custom form configurations are migrated automatically -- no manual migration required.', 'notifima' ),
					'layout'      => 'card',
				),
				'actions'   => array(
					array(
						'id'    => 'install',
						'label' => __( 'Install both', 'notifima' ),
						'type'  => 'url',
						'url'   => admin_url( 'plugin-install.php?s=vuloform&tab=search&type=term' ),
					),
					array(
						'id'    => 'learn_more',
						'label' => __( 'Learn more', 'notifima' ),
						'type'  => 'url',
						'url'   => 'https://wordpress.org/plugins/vulomail/',
					),
					array(
						'id'    => 'dismiss',
						'label' => __( 'Dismiss', 'notifima' ),
						'type'  => 'dismiss',
					),
				),
				'frequency' => array(
					'max_impressions' => 2,
					'cooldown_days'   => 365,
				),
			)
		);
	}

}
