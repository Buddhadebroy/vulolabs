<?php
/**
 * Communications class file.
 *
 * @package MultiVendorX
 */

namespace MultiVendorX\Discovery;

use MultiVendorX\Utill;
use VuloLabs\Engagement\Engagement;
use VuloLabs\Integrations\CompanionInstaller;

defined( 'ABSPATH' ) || exit;

/**
 * Promotes VuloForm/VuloMail to administrators who haven't installed them yet, through the
 * shared Engagement Framework - same pattern as CatalogX's/Notifima's own Discovery\Communications.
 * Previously a bespoke `admin_notices` hook on MultiVendorX\AdminNotice (own styling, own
 * permanent-dismiss AJAX handler); this is the framework-routed replacement, competing fairly
 * for the single promotional-notice slot alongside any onboarding campaign.
 *
 * @package MultiVendorX
 */
class Communications {

	/**
	 * @var CompanionInstaller
	 */
	private $companion_installer;

	/**
	 * Requests the VuloForm/VuloMail promotion notice from the shared framework, if available.
	 */
	public function __construct() {
		// Only ever installs/activates VuloForm + VuloMail when the admin clicks "Install both"
		// below -- never silently.
		$this->companion_installer = new class() extends CompanionInstaller {
			public function __construct() {
				parent::__construct(
					'multivendorx_install_vuloform_vulomail',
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
				<?php esc_html_e( 'MultiVendorX could not install VuloForm/VuloMail automatically -- this server could not reach WordPress.org. Please install and activate "VuloForm" and "VuloMail" manually from Plugins → Add New.', 'multivendorx' ); ?>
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
				'label' => __( 'Install and activate', 'multivendorx' ),
				'type'  => 'url',
				'url'   => $this->companion_installer->install_url(),
			),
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
					'description' => __( 'From version 5.1.0 onwards, all form and email customizations are supported through two dedicated, completely free plugins: VuloForm to customize your vendor registration forms and other forms, and VuloMail to customize your email templates. Install both and your existing custom form configurations are migrated automatically - no manual migration required.', 'multivendorx' ),
					'layout'      => 'card',
				),
				'actions'  => $actions,
			)
		);
	}

}
