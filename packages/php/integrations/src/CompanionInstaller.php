<?php
/**
 * CompanionInstaller class file.
 *
 * @package VuloLabs\Integrations
 */

namespace VuloLabs\Integrations;

defined( 'ABSPATH' ) || exit;

/**
 * Installs/activates one or more companion plugins (e.g. VuloForm + VuloMail) in one request,
 * but ONLY when the admin explicitly clicks an "Install" button -- never silently on page load.
 * Registers an `admin_post_{action}` handler; nothing runs until that exact request comes in with
 * a valid nonce and the right capabilities, so this never installs anything the admin didn't just
 * ask for.
 */
abstract class CompanionInstaller {

	/**
	 * `plugin_slug => fully-qualified main class` for every companion this button installs, e.g.
	 * `array( 'vuloform' => '\VuloForm\VuloForm', 'vulomail' => '\VuloMail\VuloMail' )`.
	 *
	 * @var array
	 */
	private $plugins;

	/**
	 * Unique action name for this button, e.g. 'multivendorx_install_vuloform_vulomail'.
	 *
	 * @var string
	 */
	private $action;

	/**
	 * Records an install/activation failure in the plugin's own log.
	 *
	 * @param mixed $error Usually a `WP_Error`.
	 * @return void
	 */
	abstract protected function log( $error );

	/**
	 * @param string $action  Unique `admin_post` action name for this button.
	 * @param array  $plugins `plugin_slug => fully-qualified main class`.
	 */
	public function __construct( $action, array $plugins ) {
		$this->action  = $action;
		$this->plugins = $plugins;

		add_action( 'admin_post_' . $action, array( $this, 'handle_request' ) );
	}

	/**
	 * The nonced "Install both" link -- the only thing that can ever trigger install().
	 *
	 * @return string
	 */
	public function install_url() {
		return wp_nonce_url( admin_url( 'admin-post.php?action=' . $this->action ), $this->action );
	}

	/**
	 * Query arg `handle_request()` appends to the redirect so the admin sees whether it actually
	 * worked -- e.g. there's no outbound internet access to wordpress.org, which otherwise fails
	 * completely silently from the admin's point of view (the button just looks like it did
	 * nothing). 'success' once every companion is active, 'error' if any isn't.
	 *
	 * @return string
	 */
	public function result() {
		$value = (string) filter_input( INPUT_GET, $this->action . '_result' );
		$value = $value ? sanitize_key( $value ) : '';

		return in_array( $value, array( 'success', 'error' ), true ) ? $value : '';
	}

	/**
	 * Handles the explicit `admin-post.php` request: verifies the nonce and capabilities, installs
	 * and activates every companion not already active, then returns the admin to where they were
	 * with `result()` set so the page can report success/failure.
	 *
	 * @return void
	 */
	public function handle_request() {
		check_admin_referer( $this->action );

		if ( ! current_user_can( 'install_plugins' ) || ! current_user_can( 'activate_plugins' ) ) {
			wp_die( esc_html( 'Sorry, you are not allowed to install plugins on this site.' ) );
		}

		$all_active = true;

		foreach ( $this->plugins as $slug => $class ) {
			$this->install_and_activate( $slug, $class );

			if ( ! class_exists( $class ) ) {
				$all_active = false;
			}
		}

		$redirect = wp_get_referer() ? wp_get_referer() : admin_url();
		$redirect = add_query_arg( $this->action . '_result', $all_active ? 'success' : 'error', $redirect );

		wp_safe_redirect( $redirect );
		exit;
	}

	/**
	 * Installs (if needed) and activates one companion plugin.
	 *
	 * @param string $slug  Plugin slug, e.g. 'vuloform'.
	 * @param string $class Fully-qualified main class, e.g. '\VuloForm\VuloForm'.
	 * @return void
	 */
	private function install_and_activate( $slug, $class ) {
		if ( class_exists( $class ) ) {
			return;
		}

		require_once ABSPATH . 'wp-admin/includes/plugin.php';

		$main_file   = $slug . '.php';
		$plugin_file = '';

		foreach ( array_keys( get_plugins() ) as $file ) {
			if ( basename( $file ) === $main_file ) {
				$plugin_file = $file;
				break;
			}
		}

		if ( $plugin_file ) {
			$activated = activate_plugin( $plugin_file );

			if ( is_wp_error( $activated ) ) {
				$this->log( $activated );
			}

			return;
		}

		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/plugin-install.php';
		require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';

		$api = plugins_api(
			'plugin_information',
			array(
				'slug'   => $slug,
				'fields' => array( 'sections' => false ),
			)
		);

		if ( is_wp_error( $api ) ) {
			$this->log( $api );
			return;
		}

		$skin     = new \Automatic_Upgrader_Skin();
		$upgrader = new \Plugin_Upgrader( $skin );
		$result   = $upgrader->install( $api->download_link );

		if ( is_wp_error( $result ) || ! $result ) {
			$this->log( $result );
			return;
		}

		$installed_file = $upgrader->plugin_info();

		if ( $installed_file ) {
			$activated = activate_plugin( $installed_file );

			if ( is_wp_error( $activated ) ) {
				$this->log( $activated );
			}
		}
	}
}
