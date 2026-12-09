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
 */
class LogsController extends \WP_REST_Controller {

	/** Route base. @var string */
	protected $rest_base = 'logs';

	/** The plugin's own Logger instance. @var Logger */
	private $logger;

	/**
	 * Constructor.
	 *
	 * @param Logger $logger         The plugin's own Logger instance.
	 * @param string $rest_namespace The plugin's REST namespace to register routes under.
	 */
	public function __construct( Logger $logger, string $rest_namespace ) {
		$this->logger    = $logger;
		$this->namespace = $rest_namespace;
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
		return current_user_can( 'manage_options' );
	}

	/**
	 * Retrieve log entries, newest first.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return \WP_REST_Response
	 */
	public function get_items( $request ) {
		$result = $this->logger->read_logs( $this->daily_args( $request ) );

		$response = rest_ensure_response( $result['items'] );
		$response->header( 'X-Total', $result['total'] );
		$response->header( 'X-Page', $result['page'] );
		$response->header( 'X-Per-Page', $result['per_page'] );

		return $response;
	}

	/**
	 * Deletes daily-storage log entries matching the request's filters.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return \WP_REST_Response
	 */
	public function delete_items( $request ) {
		$result = $this->logger->delete_logs( $this->daily_args( $request ) );

		return rest_ensure_response(
			array(
				'success'       => true,
				'deleted_files' => $result['deleted_files'],
				/* translators: %d: number of deleted log files. */
				'message'       => sprintf( _n( '%d log file deleted.', '%d log files deleted.', $result['deleted_files'], 'vulolabs' ), $result['deleted_files'] ),
			)
		);
	}

	/**
	 * Streams the daily-storage log entries matching the request's filters as a plain text download.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return void
	 */
	public function download_log( $request ) {
		$content  = $this->logger->download_logs( $this->daily_args( $request ) );
		$filename = sanitize_file_name( $this->namespace . '-logs-' . gmdate( 'Y-m-d' ) . '.log' );

		header( 'Content-Description: File Transfer' );
		header( 'Content-Type: text/plain' );
		header( 'Content-Disposition: attachment; filename="' . $filename . '"' );
		header( 'Expires: 0' );
		header( 'Cache-Control: must-revalidate' );
		header( 'Pragma: public' );
		header( 'Content-Length: ' . strlen( $content ) );

		if ( ob_get_length() ) {
			ob_end_clean();
		}

		flush();

		echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- streaming the plugin's own already-redacted log content for download, not markup.

		exit;
	}

	/**
	 * Sanitized `read_logs()`/`delete_logs()`/`download_logs()` args shared by the three daily-mode
	 * endpoints above.
	 *
	 * @param \WP_REST_Request $request Request object.
	 * @return array
	 */
	private function daily_args( $request ): array {
		$args = array(
			'type'      => sanitize_text_field( (string) $request->get_param( 'type' ) ),
			'date_from' => sanitize_text_field( (string) $request->get_param( 'date_from' ) ),
			'date_to'   => sanitize_text_field( (string) $request->get_param( 'date_to' ) ),
		);

		// Omitted entirely rather than defaulted to 0, so read_logs()'s own page=1/per_page=50
		// defaults apply - absint( null ) would otherwise feed a literal 0 through as "1 per page".
		if ( null !== $request->get_param( 'page' ) ) {
			$args['page'] = absint( $request->get_param( 'page' ) );
		}

		if ( null !== $request->get_param( 'per_page' ) ) {
			$args['per_page'] = absint( $request->get_param( 'per_page' ) );
		}

		return $args;
	}
}
