<?php
/**
 * Engagement class file.
 *
 * @package VuloLabs\Engagement
 */

namespace VuloLabs\Engagement;

defined( 'ABSPATH' ) || exit;

/**
 * Main entry point for the shared MultivendorX Engagement Framework. One singleton per
 * request, shared by every consuming plugin.
 *
 * Exposes its services (`notices`, `telemetry`, `text_domain`) the same way every plugin's own
 * bootstrap class does (see e.g. Notifima\Notifima::__get()) - a container array plus a magic
 * __get(), so a consuming plugin reads them as plain properties, no accessor methods needed:
 *
 *     Engagement::instance()->register_provider( 'your-plugin-slug', 'your-plugin-slug/v1' );
 *     Engagement::instance()->notices->request( [ 'kind' => 'notice', ... ] );
 *     Engagement::instance()->notices->request( [ 'kind' => 'campaign', ... ] );
 *     Engagement::instance()->telemetry->get_consent();
 *     Engagement::instance()->dispatch( 'setup_completed', [ ... ], 'your-plugin-slug' );
 *
 * @package VuloLabs\Engagement
 */
class Engagement {

    /** @var self|null */
    private static $instance = null;

    /** Services exposed via __get(): 'storage', 'notices', 'telemetry', 'text_domain'. @var array<string, mixed> */
    private $container = array();

    /** Event listeners, keyed by event name. @var array<string, callable[]> */
    private $listeners = array();

    /** REST namespaces already registered. @var string[] */
    private $registered_namespaces = array();

    /** Registered providers, keyed by slug, value is their REST namespace. @var array<string, string> */
    private $providers = array();

    /** Private constructor - use instance(). */
    private function __construct() {
        $this->container['storage']   = new Storage();
        $this->container['telemetry'] = new Telemetry();
        $this->container['notices']   = new Notices();

        // First registered provider's slug wins - see register_provider() and __get() below.
        $this->container['text_domain'] = 'default';

        add_action( 'init', array( $this, 'ensure_telemetry_cron_scheduled' ) );
        add_action( 'multivendorx_engagement_telemetry_transmit', array( $this->container['telemetry'], 'transmit_queued_events' ) );
    }

    /** Register a listener for an event name. Any plugin/campaign manager may listen. */
    public function listen( $event, callable $callback ) {
        if ( ! isset( $this->listeners[ $event ] ) ) {
            $this->listeners[ $event ] = array();
        }
        $this->listeners[ $event ][] = $callback;
    }

    /**
     * Run local listeners, then queue the event for optional telemetry. $source is optional -
     * pass a slug previously given to register_provider() to attribute the event, or omit it
     * for an unattributed one. Never written into $payload.
     *
     * @return true|\WP_Error True on success, WP_Error if a given $source was never registered.
     */
    public function dispatch( $event, array $payload = array(), $source = '' ) {
        if ( $source ) {
            $source = sanitize_key( $source );

            if ( ! isset( $this->providers[ $source ] ) ) {
                return new \WP_Error( 'engagement_unregistered_source', 'Source is not a registered provider.' );
            }
        }

        foreach ( $this->listeners[ $event ] ?? array() as $callback ) {
            call_user_func( $callback, $payload );
        }

        $this->container['telemetry']->queue_event( $event, $payload, $source );

        return true;
    }

    /** Schedule the daily telemetry transmission cron event once. */
    public function ensure_telemetry_cron_scheduled() {
        if ( ! wp_next_scheduled( 'multivendorx_engagement_telemetry_transmit' ) ) {
            wp_schedule_event( time(), 'daily', 'multivendorx_engagement_telemetry_transmit' );
        }
    }

    /** Get (and lazily create) the shared instance. */
    public static function instance() {
        if ( null === self::$instance ) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    /** Whether a given plugin is active on this site or network. */
    public static function is_plugin_active( $plugin_file ) {
        if ( ! function_exists( 'is_plugin_active' ) ) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }

        return is_plugin_active( $plugin_file );
    }

    /**
     * Remove everything the framework stored under one plugin's id - called from that plugin's
     * own uninstall.php. Never touches the shared settings/data options other plugins still need.
     */
    public static function uninstall_plugin_data( $plugin_id ) {
        $plugin_id = sanitize_key( $plugin_id );

        delete_option( $plugin_id . '_vulocloud_connection' );
        delete_option( $plugin_id . '_engagement_activated_at' );
        delete_option( $plugin_id . '_engagement_setup_dispatched' );
        delete_transient( $plugin_id . '_vulocloud_verification_token' );
        wp_clear_scheduled_hook( $plugin_id . '_site_telemetry_daily' );
    }

    /** Register a plugin as an Engagement Framework provider. */
    public function register_provider( $source, $rest_namespace ) {
        $source = sanitize_key( $source );

        $activated_option = $source . '_engagement_activated_at';
        if ( ! get_option( $activated_option ) ) {
            update_option( $activated_option, time(), false );
        }

        $this->providers[ $source ] = $rest_namespace;

        if ( 'default' === $this->container['text_domain'] ) {
            $this->container['text_domain'] = $source;
        }

        if ( in_array( $rest_namespace, $this->registered_namespaces, true ) ) {
            return;
        }

        new Rest( $rest_namespace );
        $this->registered_namespaces[] = $rest_namespace;
    }

    /** Magic getter - exposes $container entries as plain properties. */
    public function __get( $property ) { // phpcs:ignore Universal.NamingConventions.NoReservedKeywordParameterNames.propertyFound
        if ( array_key_exists( $property, $this->container ) ) {
            return $this->container[ $property ];
        }

        return new \WP_Error( sprintf( 'Call to unknown property %s.', $property ) );
    }
}
