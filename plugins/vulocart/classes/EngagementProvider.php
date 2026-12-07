<?php
/**
 * EngagementProvider class file.
 *
 * @package VuloCart
 */

namespace VuloCart;

defined( 'ABSPATH' ) || exit;

use VuloLabs\Engagement\Engagement;

/**
 * Registers VuloCart as a provider of the shared Engagement Framework's admin notices.
 * VuloCart already runs its own VuloCloud AI-gateway connection (AI\VuloCloudConnection),
 * so this only registers the notices channel - no VuloCloudTracker here.
 */
class EngagementProvider {

    /**
     * Registers the provider if the shared framework package is available.
     */
    public function __construct() {
        if ( ! class_exists( Engagement::class ) ) {
            return;
        }

        add_action( 'vulocart_loaded', array( $this, 'register' ) );
    }

    /**
     * Register this plugin with the shared framework.
     */
    public function register() {
        Engagement::instance()->register_provider( 'vulocart', VuloCart()->rest_namespace );
    }
}
