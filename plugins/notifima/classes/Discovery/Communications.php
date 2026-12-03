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

		add_action( 'init', array( $this, 'request_form_email_customization_notice' ) );

		// TEMPORARY -- sample `immediate` notice to compare against the existing queued
		// (onboarding campaign) notice, remove before release.
		add_action( 'init', array( $this, 'request_sample_immediate_notice' ) );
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
