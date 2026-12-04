<?php
/**
 * Rest class file.
 *
 * @package VuloLabs\Engagement
 */

namespace VuloLabs\Engagement;

defined( 'ABSPATH' ) || exit;

/**
 * REST endpoints for the Engagement Framework, registered under each consuming plugin's
 * own REST namespace. Never exposes unrestricted notice creation - only reads the existing
 * queue/preferences or applies an interaction/consent decision a capability check allows.
 *
 * @package VuloLabs\Engagement
 */
class Rest {

    /** Owning REST namespace - a new Rest is constructed per consuming plugin, see Engagement::register_provider(). @var string */
    private $namespace;

    public function __construct( $rest_namespace ) {
        $this->namespace = $rest_namespace;

        add_action( 'rest_api_init', array( $this, 'register_routes' ) );
    }

    /** Register the four engagement REST routes. */
    public function register_routes() {
        register_rest_route(
            $this->namespace,
            '/engagement/notices',
            array(
                'methods'             => \WP_REST_Server::READABLE,
                'callback'            => array( $this, 'get_notices' ),
                'permission_callback' => array( $this, 'permissions_check' ),
            )
        );

        register_rest_route(
            $this->namespace,
            '/engagement/notices/(?P<id>[a-z0-9_-]+)/interaction',
            array(
                'methods'             => \WP_REST_Server::CREATABLE,
                'callback'            => array( $this, 'post_interaction' ),
                'permission_callback' => array( $this, 'permissions_check' ),
                'args'                => array(
                    'id' => array(
                        'required'          => true,
                        'sanitize_callback' => 'sanitize_key',
                    ),
                ),
            )
        );

        register_rest_route(
            $this->namespace,
            '/engagement/preferences',
            array(
                'methods'             => \WP_REST_Server::READABLE,
                'callback'            => array( $this, 'get_preferences' ),
                'permission_callback' => array( $this, 'permissions_check' ),
            )
        );

        register_rest_route(
            $this->namespace,
            '/engagement/consent',
            array(
                'methods'             => \WP_REST_Server::CREATABLE,
                'callback'            => array( $this, 'post_consent' ),
                'permission_callback' => array( $this, 'permissions_check' ),
            )
        );
    }

    /** Capability + nonce check shared by every engagement route. */
    public function permissions_check( \WP_REST_Request $request ) {
        if ( ! current_user_can( 'manage_options' ) ) {
            return false;
        }

        $nonce = $request->get_header( 'X-WP-Nonce' );
        return (bool) $nonce && wp_verify_nonce( $nonce, 'wp_rest' );
    }

    /** GET /engagement/notices - eligible, priority-sorted notices. */
    public function get_notices() {
        return rest_ensure_response( Engagement::instance()->notices->get_eligible_notices() );
    }

    /** POST /engagement/notices/{id}/interaction. */
    public function post_interaction( \WP_REST_Request $request ) {
        $result = Engagement::instance()->notices->handle_interaction(
            $request->get_param( 'id' ),
            sanitize_key( (string) $request->get_param( 'interaction' ) ),
            (array) $request->get_param( 'payload' )
        );

        if ( is_wp_error( $result ) ) {
            return $result;
        }

        return rest_ensure_response( array( 'success' => true ) );
    }

    /** GET /engagement/preferences - current telemetry consent record only. */
    public function get_preferences() {
        $telemetry = Engagement::instance()->telemetry;

        return rest_ensure_response(
            array(
                'telemetry_consent' => $telemetry->get_consent(),
                'should_prompt'     => $telemetry->should_prompt_for_consent(),
            )
        );
    }

    /** POST /engagement/consent - accept|decline|dismiss|revoke. */
    public function post_consent( \WP_REST_Request $request ) {
        $telemetry = Engagement::instance()->telemetry;
        $decision  = sanitize_key( (string) $request->get_param( 'decision' ) );

        if ( ! $telemetry->apply_consent_decision( $decision ) ) {
            return new \WP_Error( 'engagement_invalid_consent_decision', 'Unknown consent decision.', array( 'status' => 400 ) );
        }

        return rest_ensure_response( array( 'telemetry_consent' => $telemetry->get_consent() ) );
    }
}
