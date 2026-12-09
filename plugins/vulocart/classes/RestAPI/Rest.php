<?php
/**
 * Rest class file.
 *
 * @package VuloCart
 */

namespace VuloCart\RestAPI;

use VuloLabs\Logging\LogsController;

defined( 'ABSPATH' ) || exit;

/**
 * Plugin-level REST dispatcher: creates the core controllers and calls `register_routes()` on each at
 * `rest_api_init`.
 *
 * Module controllers (for example `modules/Cart/Rest.php`, `modules/Order/Rest.php` and the vulocart-pro modules)
 * register themselves instead. The `vulocart_rest_controllers` filter lets anything else add a controller to this
 * dispatcher.
 *
 * @class       Rest class
 * @version     1.0.0
 * @author      VuloLabs
 */
class Rest {

    /**
     * Every registered controller, keyed by a short id.
     *
     * @var array<string, \WP_REST_Controller>
     */
    private array $controllers = array();

    /**
     * Rest constructor.
     */
    public function __construct() {
        add_action( 'rest_api_init', array( $this, 'register_routes' ) );
    }

    /**
     * Instantiates every controller (own + filtered-in) and registers its
     * routes. A filtered-in controller that isn't already an instance, or
     * doesn't extend \WP_REST_Controller, is silently skipped.
     *
     * @return void
     */
    public function register_routes(): void {
        $this->controllers = array(
            'products'      => new Controllers\Products(),
            'modules'        => new Controllers\Modules(),
            'settings'       => new Controllers\Settings(),
            'terms'          => new Controllers\Terms(),
            'attributes'     => new Controllers\Attributes(),
            'inventory'      => new Controllers\Inventory(),
            'dashboard'      => new Controllers\Dashboard(),
            'product_types' => new Controllers\ProductTypes(),
            'checkout'       => new Controllers\Checkout(),
            'sdk'            => new Controllers\Sdk(),
            'logs'           => new LogsController( \VuloCart()->logger, \VuloCart()->rest_namespace ),
        );

        $extra_controllers = apply_filters( 'vulocart_rest_controllers', array() );

        foreach ( $extra_controllers as $key => $controller ) {
            if ( $controller instanceof \WP_REST_Controller ) {
                $this->controllers[ $key ] = $controller;
            }
        }

        foreach ( $this->controllers as $controller ) {
            $controller->register_routes();
        }
    }
}
