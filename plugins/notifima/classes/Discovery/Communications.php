<?php
/**
 * Communications class file.
 *
 * @package Notifima
 */

namespace Notifima\Discovery;

use Notifima\Utill;
use VuloLabs\Engagement\Engagement;
use VuloLabs\Integrations\CompanionInstaller;

defined( 'ABSPATH' ) || exit;

/**
 * Promotes VuloMail to administrators who haven't installed it yet.
 *
 * @version     3.1.9
 * @package     Notifima
 */
class Communications {

	/**
	 * @var CompanionInstaller
	 */
	private $companion_installer;

	/**
	 * Requests the VuloMail promotion notice from the shared framework, if available.
	 */
	public function __construct() {
		// Only ever installs/activates VuloForm + VuloMail when the admin clicks "Install both"
		// below -- never silently.
		$this->companion_installer = new class() extends CompanionInstaller {
			public function __construct() {
				parent::__construct(
					'notifima_install_vuloform_vulomail',
					array(
						'vuloform' => '\VuloForm\VuloForm',
						'vulomail' => '\VuloMail\VuloMail',
					)
				);
			}

			protected function log( $error ) {
				Utill::log( $error );
			}
		};

		add_action( 'admin_notices', array( $this, 'render_install_error_notice' ) );

		if ( ! class_exists( Engagement::class ) ) {
			return;
		}

		add_action( 'init', array( $this, 'request_vulomail_notice' ) );
		add_action( 'init', array( $this, 'request_form_email_customization_notice' ) );
	}

	/**
	 * Shown after "Install and activate" fails -- e.g. this server can't reach wordpress.org --
	 * which otherwise looks like the button just did nothing.
	 */
	public function render_install_error_notice() {
		if ( 'error' !== $this->companion_installer->result() || ! current_user_can( 'activate_plugins' ) ) {
			return;
		}
		?>
		<div class="notice notice-warning is-dismissible">
			<p>
				<?php esc_html_e( 'Notifima could not install VuloForm/VuloMail automatically -- this server could not reach WordPress.org. Please install and activate "VuloForm" and "VuloMail" manually from Plugins → Add New.', 'notifima' ); ?>
			</p>
		</div>
		<?php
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
	 * Announces VuloForm/VuloMail as the dedicated form/email customization path. Shows by
	 * default ('operational' -- no impression cap) until both are installed and active; always
	 * dismissible by the admin in the meantime.
	 */
	public function request_form_email_customization_notice() {
		if ( ! is_admin() ) {
			return;
		}

		if ( class_exists( '\VuloForm\VuloForm' ) && class_exists( '\VuloMail\VuloMail' ) ) {
			return;
		}

		$actions = array(
			array(
				'id'    => 'install',
				'label' => __( 'Install and activate', 'notifima' ),
				'type'  => 'url',
				'url'   => $this->companion_installer->install_url(),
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
					'description' => __( 'From version 3.2.0 onwards, all form and email customizations are supported through two dedicated, completely free plugins: VuloForm to customize your subscription forms, and VuloMail to customize your email templates. Install both and your existing custom form configurations are migrated automatically - no manual migration required.', 'notifima' ),
					'layout'      => 'card',
				),
				'actions' => $actions,
			)
		);
	}

}
