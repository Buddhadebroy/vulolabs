<?php
/**
 * LogsController class file.
 *
 * @package VuloLabs\Logging
 */

namespace VuloLabs\Logging;

defined( 'ABSPATH' ) || exit;

/**
 * Generic `logs` REST endpoints (view, clear, download) for a plugin's own Logger, matching the
 * zyra `LogViewerInput` component's expected request/response shape. One instance per consuming
 * plugin, registered under that plugin's own REST namespace.
 *
 * A Pro plugin sharing its free counterpart's REST namespace must pass a distinct `$rest_base`
 * (e.g. `pro-logs`) to avoid colliding with the free plugin's own `logs` route on that namespace -
 * zyra's `LogViewerInput` only needs a different `apiLink` to target it, no namespace change.
 */
class LogsController extends \WP_REST_Controller {

	/**
	 * Route base.
	 *
	 * @var string
	 */
	protected $rest_base = 'logs';

	/**
	 * The plugin's own Logger instance.
	 *
	 * @var Logger
	 */
	private $logger;

	/**
	 * Capability required to view/clear/download the log.
	 *
	 * @var string
	 */
	private $capability;

	/**
	 * Whether `get_items()` returns `Logger::entries()`'s structured rows (type/timestamp/message/raw)
	 * instead of `Logger::tail()`'s flat lines.
	 *
	 * @var bool
	 */
	private $structured;

	/**
	 * Constructor.
	 *
	 * @param Logger $logger         The plugin's own Logger instance.
	 * @param string $rest_namespace The plugin's REST namespace to register routes under.
	 * @param string $capability     Capability required to view/clear/download the log.
	 * @param string $rest_base      Route base, default `logs`. Override when sharing a namespace with another Logger (e.g. a Pro plugin on its free counterpart's namespace).
	 * @param bool   $structured     Return `entries()`'s structured rows instead of `tail()`'s flat lines.
	 *                               Only set this once the consuming plugin's zyra `LogViewerInput` has
	 *                               been updated to read that shape - the published @multivendorx/zyra
	 *                               still expects flat lines and will throw on a structured row.
	 */
	public function __construct( Logger $logger, string $rest_namespace, string $capability = 'manage_options', string $rest_base = 'logs', bool $structured = false ) {
		$this->logger     = $logger;
		$this->namespace  = $rest_namespace;
		$this->capability = $capability;
		$this->rest_base  = $rest_base;
		$this->structured = $structured;
	}

	/**
	 * Register REST API routes.
	 *
	 * @return void
	 */
	public function register_routes() {
		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base,
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'get_items' ),
					'permission_callback' => array( $this, 'permissions_check' ),
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'delete_items' ),
					'permission_callback' => array( $this, 'permissions_check' ),
				),
			)
		);

		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base . '/download',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'download_log' ),
					'permission_callback' => array( $this, 'permissions_check' ),
				),
			)
		);
	}

	/**
	 * Check API request permissions.
	 *
	 * @return bool
	 */
	public function permissions_check() {
		return current_user_can( $this->capability ); // phpcs:ignore WordPress.WP.Capabilities.Unknown
	}

	/**
	 * Retrieve log entries, newest first.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return \WP_REST_Response
	 */
	public function get_items( $request ) {
		$limit = absint( $request->get_param( 'logcount' ) ?: 100 );

		if ( ! $this->structured ) {
			return rest_ensure_response( $this->logger->tail( $limit ) );
		}

		return rest_ensure_response(
			$this->logger->entries(
				$limit,
				sanitize_text_field( (string) $request->get_param( 'type' ) ),
				sanitize_text_field( (string) $request->get_param( 'date_from' ) ),
				sanitize_text_field( (string) $request->get_param( 'date_to' ) )
			)
		);
	}

	/**
	 * Clear the log file.
	 *
	 * @return \WP_REST_Response
	 */
	public function delete_items() {
		$this->logger->clear();

		return rest_ensure_response(
			array(
				'success' => true,
				'message' => __( 'Logs cleared successfully.', 'vulolabs' ),
			)
		);
	}

	/**
	 * Stream the log file for download.
	 *
	 * @return void|\WP_Error
	 */
	public function download_log() {
		$filename = $this->logger->filename();
		$path     = $this->logger->path();

		if ( '' === $filename || ! file_exists( $path ) ) {
			return new \WP_Error(
				'log_file_missing',
				__( 'Log file not found.', 'vulolabs' ),
				array( 'status' => 404 )
			);
		}

		header( 'Content-Description: File Transfer' );
		header( 'Content-Type: application/octet-stream' );
		header( 'Content-Disposition: attachment; filename="' . $filename . '"' );
		header( 'Expires: 0' );
		header( 'Cache-Control: must-revalidate' );
		header( 'Pragma: public' );
		header( 'Content-Length: ' . filesize( $path ) );

		if ( ob_get_length() ) {
			ob_end_clean();
		}

		flush();

		readfile( $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_read.readfile -- streaming a local debug log, not a remote URL.

		exit;
	}
}
