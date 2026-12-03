<?php
/**
 * LicenseManager class file.
 *
 * @package VuloLabs\Licensing
 */

namespace VuloLabs\Licensing;

defined( 'ABSPATH' ) || exit;

/**
 * Wraps the shared WcAmClient license client with a plugin's own menu/settings/notice hooks.
 * One instance per consuming plugin, fully configured through the constructor - no plugin-
 * specific code lives here, so every plugin gets identical behavior from one copy of this class
 * instead of duplicating it (this absorbed what used to be a near-identical
 * CatalogXPro\License\LicenseManager, MultiVendorXPro\License\LicenseManager,
 * NotifimaPro\License\LicenseManager and MooWoodlePro\License\LicenseManager).
 *
 * @package VuloLabs\Licensing
 */
class LicenseManager {

	/**
	 * The vendored WcAmClient instance this class delegates license checks to.
	 *
	 * @var WcAmClient|null
	 */
	private $WC_AM_Client = null;

	/**
	 * Cached result of the last get_license_status() call.
	 *
	 * @var bool|null
	 */
	private $license_status = null;

	/**
	 * Base URL of this plugin, used to enqueue the license page's stylesheet.
	 *
	 * @var string
	 */
	private $plugin_url = '';

	/**
	 * Admin menu slug this plugin's license submenu page is attached under, and the `page`
	 * query arg of its Settings screen's License tab.
	 *
	 * @var string
	 */
	private $parent_slug = '';

	/**
	 * Human-readable product name shown on the license page.
	 *
	 * @var string
	 */
	private $software_title = '';

	/**
	 * Current plugin version, passed to the license server on activation checks.
	 *
	 * @var string
	 */
	private $plugin_version = '';

	/**
	 * Product token used to namespace this plugin's license hooks/options.
	 *
	 * @var string
	 */
	private $plugin_token = '';

	/**
	 * Text domain used for this plugin's license-page strings - doubles as the translation
	 * domain for every __()/esc_html__() call below, since this one class serves several
	 * plugins' own domains.
	 *
	 * @var string
	 */
	private $text_domain = '';

	/**
	 * Valid product ids this license is allowed to activate against.
	 *
	 * @var array
	 */
	private $product_ids = array();

	/**
	 * Fully-qualified class name of a `::render( array $notice )` notice component to use
	 * instead of a plain `<div class="notice">`, when the consuming plugin has one (and it's
	 * actually loaded) - e.g. `\MultiVendorX\AdminNotice`.
	 *
	 * @var string
	 */
	private $notice_renderer_class = '';

	/**
	 * Whether to keep the legacy standalone License submenu page (`register_menu()`/
	 * `config_page()`) and its stylesheet wired up, for plugins that still reference them.
	 *
	 * @var bool
	 */
	private $legacy_menu = false;

	/**
	 * Translated strings used on the license settings page.
	 *
	 * @var array
	 */
	public $translated_strings = array();

	/**
	 * Set up the license client and register the admin hooks it needs.
	 *
	 * @param string $file         Main plugin file path.
	 * @param string $parent_slug  Admin menu slug this plugin's Settings screen lives under.
	 * @param string $const_prefix Prefix used to look up this plugin's license constants
	 *                             (`{$const_prefix}PRODUCT_IDS`, `SOFTWARE_TITLE`, `PLUGIN_TOKEN`,
	 *                             `PLUGIN_VERSION`, `TEXT_DOMAIN`, `SERVER_URL`).
	 * @param array  $options      {
	 *     Optional.
	 *
	 *     @type bool   $legacy_menu            Keep the standalone License submenu page wired up.
	 *     @type string $notice_renderer_class   `::render( array $notice )` component to use
	 *                                           instead of a plain notice div.
	 * }
	 */
	public function __construct( $file, $parent_slug, $const_prefix, array $options = array() ) {
		$this->plugin_url            = trailingslashit( plugins_url( '', $file ) );
		$this->parent_slug           = $parent_slug;
		$this->legacy_menu           = ! empty( $options['legacy_menu'] );
		$this->notice_renderer_class = $options['notice_renderer_class'] ?? '';
		$this->product_ids           = get_defined_constants( true )['user'][ $const_prefix . 'PRODUCT_IDS' ];
		$this->software_title        = get_defined_constants( true )['user'][ $const_prefix . 'SOFTWARE_TITLE' ];
		$this->plugin_token          = get_defined_constants( true )['user'][ $const_prefix . 'PLUGIN_TOKEN' ];
		$this->plugin_version        = get_defined_constants( true )['user'][ $const_prefix . 'PLUGIN_VERSION' ];
		$this->text_domain           = get_defined_constants( true )['user'][ $const_prefix . 'TEXT_DOMAIN' ];
		$api_url                     = get_defined_constants( true )['user'][ $const_prefix . 'SERVER_URL' ];

		add_action( 'init', array( $this, 'initialize_strings' ) );

		// Create object of WcAmClient class.
		$this->WC_AM_Client = new WcAmClient( $file, '', null, $this->plugin_version, 'plugin', $api_url, $this->software_title, $this->text_domain );

		// Overwrite the member variable of WcAmClient class.
		$this->WC_AM_Client->wc_am_settings_menu_title = 'License';
		$this->WC_AM_Client->wc_am_activation_tab_key  = $this->plugin_token . '-license';

		add_action( 'admin_init', array( &$this, 'activation' ), 5 );

		// No License submenu of its own: the license form lives in this plugin's own
		// Settings → License tab (the free plugin draws it from get_settings_form_data(), passed
		// through its own `{plugin}_update_pro_data` filter). The old page's URL still works and
		// lands there.
		remove_action( 'admin_menu', array( $this->WC_AM_Client, 'register_menu' ) );
		// Fired when WordPress is about to refuse an unregistered admin page, before admin_init.
		add_action( 'admin_page_access_denied', array( $this, 'redirect_legacy_license_page' ) );

		// Remove setting load function and add new one.
		remove_action( 'admin_init', array( $this->WC_AM_Client, 'load_settings' ) );
		add_action( 'admin_init', array( $this, 'load_settings' ) );

		// Remove default inactive notice and add new one.
		if ( has_action( 'admin_notices', array( $this->WC_AM_Client, 'inactive_notice' ) ) ) {
			remove_action( 'admin_notices', array( $this->WC_AM_Client, 'inactive_notice' ) );
			add_action( 'admin_notices', array( $this, 'inactive_notice' ) );
		}

		// Success or Error notice on time of activation or deactivation.
		add_action( 'admin_notices', array( $this, 'activation_notice' ) );

		// Check product id is valid or not.
		add_filter( 'validate_licence_' . $this->text_domain . '_product_id', array( $this, 'check_product_id' ), 10, 2 );

		if ( $this->legacy_menu ) {
			add_action( 'admin_enqueue_scripts', array( &$this, 'add_style_in_licence_page' ), 100 );
		}
	}

	/**
	 * Build the translated strings used on the license settings page.
	 *
	 * @return void
	 */
	public function initialize_strings() {
		$this->translated_strings = array(
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain -- $this->text_domain is this plugin's own domain, see class docblock.
			'settings_title' => esc_html__( 'License Manager', $this->text_domain ),
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
			'activate'       => esc_html__( 'Activate', $this->text_domain ),
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
			'deactivate'     => esc_html__( 'Deactivate', $this->text_domain ),
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
			'api_key'        => esc_html__( 'API Key', $this->text_domain ),
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
			'product_id'     => esc_html__( 'Product ID', $this->text_domain ),
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
			'api_key_status' => esc_html__( 'API Key Status', $this->text_domain ),
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
			'activated'      => esc_html__( 'Activated', $this->text_domain ),
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
			'deactivated'    => esc_html__( 'Deactivated', $this->text_domain ),
			'notice'         => sprintf(
				/* translators: %1$s and %5$s: software title, %2$s: plugin/theme, %3$s: opening link tag, %4$s: closing link tag. */
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				__( 'The <strong>%1$s</strong> API Key has not been activated, so the %2$s is inactive! %3$sClick here%4$s to activate <strong>%5$s</strong>.', $this->text_domain ),
				esc_attr( $this->software_title ),
				esc_attr( $this->WC_AM_Client->plugin_or_theme ),
				'<a href="' . esc_url( $this->get_settings_tab_url() ) . '">',
				'</a>',
				esc_attr( $this->software_title )
			),
			// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
			'staging_notice' => esc_html__( 'No license key is required on staging sites—you can fully test the plugin before activating it on your live site.', $this->text_domain ),
		);
	}

	/**
	 * Set css in licence page.
	 *
	 * @return void
	 */
	public function add_style_in_licence_page() {
		if ( get_current_screen()->id === $this->parent_slug . '_page_' . $this->WC_AM_Client->wc_am_activation_tab_key ) {
			wp_enqueue_style( 'license-admin-style', $this->plugin_url . 'classes/License/license.css', array(), $this->plugin_version );
		}
	}

	/**
	 * Set default value.
	 *
	 * @return void
	 */
	public function activation() {
		if ( empty( $this->WC_AM_Client->data ) ) {
			$this->WC_AM_Client->activation();
			$this->WC_AM_Client->data = get_option( $this->WC_AM_Client->data_key, array() );
		}
	}

	/**
	 * The License tab of this plugin's Settings screen, where the license form lives.
	 *
	 * @return string Admin URL.
	 */
	public function get_settings_tab_url() {
		return admin_url( 'admin.php?page=' . $this->parent_slug . '#&tab=settings&subtab=license' );
	}

	/**
	 * Send the old License page (a submenu before the form moved into Settings) to
	 * Settings → License, so bookmarks and old links keep working.
	 *
	 * @return void
	 */
	public function redirect_legacy_license_page() {
		$page = sanitize_key( (string) filter_input( INPUT_GET, 'page', FILTER_DEFAULT ) );

		if ( $page && $page === $this->WC_AM_Client->wc_am_activation_tab_key ) {
			wp_safe_redirect( $this->get_settings_tab_url() );
			exit;
		}
	}

	/**
	 * What Settings → License needs to draw the license form: the same form the old License page printed with
	 * settings_fields() and the client's field callbacks, posting to options.php. Submitting it therefore runs
	 * exactly the old path - options.php checks the nonce, then update_option() runs the callback load_settings()
	 * registered (WcAmClient::validate_options() to activate, deactivate_license_key() to deactivate), and
	 * activation_notice() shows the result after options.php redirects back to the tab.
	 *
	 * @return array Form fields and current state, or an empty array for users who can't manage the license.
	 */
	public function get_settings_form_data() {
		if ( ! current_user_can( 'manage_woocommerce' ) || empty( $this->WC_AM_Client->data_key ) ) {
			return array();
		}

		$client     = $this->WC_AM_Client;
		$data_key   = $client->data_key;
		$is_staging = $client->is_staging();
		$is_active  = (bool) $this->get_license_status();
		$api_key    = ! empty( $client->data[ $client->wc_am_api_key_key ] ) ? $client->data[ $client->wc_am_api_key_key ] : '';

		// Same value the old API Key field showed (WcAmClient::wc_am_api_key_field()), including its filter.
		$api_key = $is_staging ? '**********' : (string) apply_filters( 'wc_am_api_key_field_value', $api_key, $data_key, $client->data );

		$form = array(
			'is_active'  => $is_active,
			'is_staging' => $is_staging,
			'title'      => $this->software_title,
			'action_url' => admin_url( 'options.php' ),
			// The hidden fields settings_fields( $data_key ) prints.
			'hidden'     => array(
				'option_page'      => $data_key,
				'action'           => 'update',
				'_wpnonce'         => wp_create_nonce( $data_key . '-options' ),
				// Where options.php sends the browser back to (a path, as settings_fields() would print).
				'_wp_http_referer' => wp_make_link_relative( $this->get_settings_tab_url() ),
			),
			'fields'     => array(
				array(
					'name'  => $data_key . '[' . $client->wc_am_api_key_key . ']',
					// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
					'label' => $this->translated_strings['api_key'] ?? __( 'API Key', $this->text_domain ),
					'value' => $api_key,
				),
			),
			'strings'    => array(
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'activate'       => $this->translated_strings['activate'] ?? __( 'Activate', $this->text_domain ),
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'deactivate'     => $this->translated_strings['deactivate'] ?? __( 'Deactivate', $this->text_domain ),
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'status'         => $this->translated_strings['api_key_status'] ?? __( 'API Key Status', $this->text_domain ),
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'activated'      => $this->translated_strings['activated'] ?? __( 'Activated', $this->text_domain ),
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'deactivated'    => $this->translated_strings['deactivated'] ?? __( 'Deactivated', $this->text_domain ),
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'staging_notice' => $this->translated_strings['staging_notice'] ?? __( 'No license key is required on staging sites—you can fully test the plugin before activating it on your live site.', $this->text_domain ),
			),
		);

		// Product ID field, only when the client has no fixed product id (WcAmClient::wc_am_product_id_field()).
		if ( $client->no_product_id ) {
			$product_id = $is_staging ? '****' : get_option( $client->wc_am_product_id );

			$form['fields'][] = array(
				'name'  => $client->wc_am_product_id,
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'label' => $this->translated_strings['product_id'] ?? __( 'Product ID', $this->text_domain ),
				'value' => $product_id ? (string) $product_id : '',
			);
		}

		return $form;
	}

	/**
	 * Register submenu page.
	 *
	 * No longer hooked: the license form moved to Settings → License. Kept for code that still calls it.
	 *
	 * @return void
	 */
	public function register_menu() {
		add_submenu_page(
			$this->parent_slug,
			'License',
			'License',
			'manage_woocommerce',
			$this->WC_AM_Client->wc_am_activation_tab_key,
			array( &$this, 'config_page' ),
			999
		);
	}

	/**
	 * License submenu page's content to display.
	 *
	 * @return void
	 */
	public function config_page() {
		?>
		<div class='licence-manager'>
			<h2><?php echo esc_html( $this->translated_strings['settings_title'] ); ?></h2>
			<form action='options.php' method='post'>
				<div class="main">
					<?php
					settings_fields( $this->WC_AM_Client->data_key );
					do_settings_sections( $this->WC_AM_Client->wc_am_activation_tab_key );

					if ( $this->WC_AM_Client->is_staging() ) {
						return;
					}

					// Display submit button conditionaly.
					if ( ! $this->get_license_status() ) {
						submit_button( $this->translated_strings['activate'] );
					} else {
						submit_button( $this->translated_strings['deactivate'] );
					}
					?>
				</div>
			</form>
		</div>
		<?php
	}

	/**
	 * Load the settings in license page
	 *
	 * @return void
	 */
	public function load_settings() {
		// Prepare callback function based on api key status.
		// If api key is active then callback function will be deactivation function.
		// If api key is not active then callback function will be activation function.
		$this->sync_activation_option();

		if ( ! $this->get_license_status() ) {
			$callback_function = array( $this->WC_AM_Client, 'validate_options' );
		} else {
			$callback_function = array( $this, 'deactivate_license_key' );
		}

		register_setting( $this->WC_AM_Client->data_key, $this->WC_AM_Client->data_key, $callback_function );

		// API Key Activation / Deactivation.
		add_settings_section(
			$this->WC_AM_Client->wc_am_api_key_key,
			'',
			array(
				$this->WC_AM_Client,
				'wc_am_api_key_text',
			),
			$this->WC_AM_Client->wc_am_activation_tab_key
		);

		// API Key.
		add_settings_field(
			$this->WC_AM_Client->wc_am_api_key_key,
			$this->translated_strings['api_key'],
			array(
				$this->WC_AM_Client,
				'wc_am_api_key_field',
			),
			$this->WC_AM_Client->wc_am_activation_tab_key,
			$this->WC_AM_Client->wc_am_api_key_key
		);

		// Product Id.
		if ( $this->WC_AM_Client->no_product_id ) {
			add_settings_field(
				'product_id',
				$this->translated_strings['product_id'],
				array(
					$this->WC_AM_Client,
					'wc_am_product_id_field',
				),
				$this->WC_AM_Client->wc_am_activation_tab_key,
				$this->WC_AM_Client->wc_am_api_key_key
			);
		}

		// API Key Status.
		add_settings_field(
			'status',
			$this->translated_strings['api_key_status'],
			array(
				$this,
				'wc_am_api_key_status',
			),
			$this->WC_AM_Client->wc_am_activation_tab_key,
			$this->WC_AM_Client->wc_am_api_key_key,
			array( 'class' => 'licence-status' )
		);
	}

	/**
	 * Echo the current activation status badge on the license settings page.
	 *
	 * @return void
	 */
	public function wc_am_api_key_status() {
		if ( $this->get_license_status() ) {
			echo '<span class="licence-activate">' . esc_html( $this->translated_strings['activated'] ) . '</span>';
		} else {
			echo '<span class="licence-deactivate">' . esc_html( $this->translated_strings['deactivated'] ) . '</span>';
		}
	}

	/**
	 * License inactive notice message.
	 *
	 * @return void
	 */
	public function inactive_notice() {
		if ( $this->WC_AM_Client->is_staging() ) {
			return;
		}

		$this->render_notice(
			array(
				'type'    => 'error',
				'icon'    => 'admin-network',
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'title'   => sprintf( __( 'Activate your %s license', $this->text_domain ), $this->software_title ),
				// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
				'message' => __( 'Pro features stay switched off until the license key is activated.', $this->text_domain ),
				'actions' => array(
					array(
						// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
						'label' => __( 'Activate license', $this->text_domain ),
						'url'   => admin_url( 'admin.php?page=' . $this->WC_AM_Client->wc_am_activation_tab_key ),
					),
				),
			),
			$this->translated_strings['notice']
		);
	}

	/**
	 * Show message in time of activation or deactivation.
	 *
	 * @return void
	 */
	public function activation_notice() {
		if ( $this->WC_AM_Client->is_staging() ) {
			$this->render_notice(
				array(
					'type'        => 'info',
					'icon'        => 'admin-network',
					'dismiss_key' => $this->plugin_token . '_staging_license',
					// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
					'title'       => __( 'No license key needed on this staging site', $this->text_domain ),
					// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
					'message'     => __( 'Test every Pro feature here, then activate your license on the live site.', $this->text_domain ),
				),
				$this->translated_strings['staging_notice'],
				'error'
			);
		}

		// It can contain error message or success message both.
		$error_message = get_transient( $this->WC_AM_Client->identifier . '_license_message' );
		delete_transient( $this->WC_AM_Client->identifier . '_license_message' );
		if ( $error_message ) {
			$type = 'success' === $error_message['view'] ? 'success' : 'error';
			$text = html_entity_decode( $error_message['message'], ENT_QUOTES );

			$this->render_notice(
				array(
					'type'        => $type,
					'icon'        => 'admin-network',
					'dismissible' => true,
					// phpcs:ignore WordPress.WP.I18n.NonSingularStringLiteralDomain
					'title'       => 'success' === $type ? __( 'License updated', $this->text_domain ) : __( 'License problem', $this->text_domain ),
					'message'     => $text,
				),
				$text,
				$error_message['view']
			);
		}
	}

	/**
	 * Print a license notice through the consuming plugin's own notice component
	 * (`$notice_renderer_class`), or as a plain WordPress notice when none was configured, or
	 * its class isn't actually loaded.
	 *
	 * @param array  $notice        Notice, as `$notice_renderer_class::render()` takes it.
	 * @param string $fallback_html Notice text (inline HTML allowed) for the plain notice.
	 * @param string $fallback_type Notice type for the plain notice.
	 * @return void
	 */
	private function render_notice( array $notice, $fallback_html, $fallback_type = '' ) {
		if ( $this->notice_renderer_class && class_exists( $this->notice_renderer_class ) ) {
			call_user_func( array( $this->notice_renderer_class, 'render' ), $notice );
			return;
		}

		printf(
			'<div class="notice notice-%1$s"><p>%2$s</p></div>',
			esc_attr( $fallback_type ? $fallback_type : $notice['type'] ),
			wp_kses_post( $fallback_html )
		);
	}

	/**
	 * Check product id present in available ids.
	 * Return true if it is available.
	 *
	 * @param bool  $isvalid    Whether the license server already considers the product id valid.
	 * @param mixed $product_id Product id reported by the license server.
	 * @return bool
	 */
	public function check_product_id( $isvalid, $product_id ) {
		return in_array( (int) $product_id, array_map( 'intval', $this->product_ids ), true );
	}

	/**
	 * Mirror a confirmed active license into this plugin's own "Activated" option.
	 *
	 * @return void
	 */
	private function sync_activation_option() {
		if ( $this->WC_AM_Client->is_staging() ) {
			return;
		}

		$activated_option = $this->WC_AM_Client->wc_am_activated_key;

		if ( $this->get_license_status() && 'Activated' !== get_option( $activated_option ) ) {
			update_option( $activated_option, 'Activated' );
		}
	}

	/**
	 * Deactivate the current license key via the vendored client.
	 *
	 * @param array|null $input Submitted settings form input, if any.
	 * @return array|null
	 */
	public function deactivate_license_key( $input = null ) {
		$this->sync_activation_option();

		$options = $this->WC_AM_Client->wc_am_license_key_deactivation( $input );

		if ( 'Deactivated' === get_option( $this->WC_AM_Client->wc_am_activated_key ) ) {
			$this->WC_AM_Client->clear_status_cache();
			$this->license_status = null;
		}

		return $options;
	}

	/**
	 * Deactivate licence forcefully.
	 *
	 * @return void
	 */
	public function deactivate() {
		$this->deactivate_license_key();
		delete_transient( $this->WC_AM_Client->identifier . '_license_message' );
	}

	/**
	 * Check license is active or not.
	 *
	 * @return bool
	 */
	public function is_active() {
		return $this->get_license_status();
	}

	/**
	 * Get license status once per request.
	 *
	 * @return bool
	 */
	public function get_license_status() {
		if ( null === $this->license_status ) {
			$this->license_status = $this->WC_AM_Client->get_api_key_status( true );
		}

		return $this->license_status;
	}
}
