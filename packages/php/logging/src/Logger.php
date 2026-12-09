<?php
/**
 * Logger class file.
 *
 * @package VuloLabs\Logging
 */

namespace VuloLabs\Logging;

defined( 'ABSPATH' ) || exit;

/**
 * Per-plugin daily, one-file-per-severity JSONL debug log, plus generic JSON-per-line and text-redaction helpers.
 */
class Logger {

	/** Plugin slug, used for the option names. @var string */
	private $slug;

	/** Largest size a log file may reach, in bytes, before the oldest half is dropped. @var int */
	private $max_bytes;

	/** Option gating whether writes actually happen. @var string */
	private $enabled_option;

	/** Checkbox-array option gating the "Advanced" verbosity level. Empty string means none. @var string */
	private $advanced_option;

	/** Resolves the Advanced toggle for a plugin whose setting isn't a flat WP option. Takes priority over $advanced_option. @var callable|null */
	private $advanced_resolver;

	/** Secret values to redact from scrubbed/appended text. @var string[] */
	private $secrets = array();

	/** Plugin identifier for the daily storage subfolder and `plugin` field. Defaults to $slug. @var string */
	private $plugin_id;

	/** Days of daily storage LogCleanup keeps before deleting a date folder. @var int */
	private $retention_days;

	/** The eight severities the daily storage writes one file per, lowercase, PSR-3 order. @var string[] */
	const SEVERITIES = array( 'debug', 'info', 'notice', 'warning', 'error', 'critical', 'alert', 'emergency' );

	/**
	 * Constructor.
	 *
	 * @param string $slug            Plugin slug.
	 * @param int    $max_bytes       Size cap in bytes.
	 * @param string $enabled_option  Option gating log(). Empty means always on.
	 * @param string $advanced_option Checkbox-array option gating log_advanced(). Empty means no Advanced level.
	 * @param string $plugin_id       Daily storage identifier. Defaults to $slug.
	 * @param int    $retention_days  Days of daily storage to keep.
	 */
	public function __construct( string $slug, int $max_bytes = 524288, string $enabled_option = '', string $advanced_option = '', string $plugin_id = '', int $retention_days = 30 ) {
		$this->slug              = $slug;
		$this->max_bytes         = $max_bytes;
		$this->enabled_option    = $enabled_option;
		$this->advanced_option   = $advanced_option;
		$this->advanced_resolver = null;
		$this->plugin_id         = '' !== $plugin_id ? $plugin_id : $slug;
		$this->retention_days    = max( 1, $retention_days );
	}

	/**
	 * Plugin slug, for LogCleanup's own per-plugin cron hook name.
	 *
	 * @return string
	 */
	public function plugin_slug(): string {
		return $this->slug;
	}

	/**
	 * Registers how to resolve the Advanced toggle for a plugin whose setting isn't a flat WP option.
	 *
	 * @param callable $resolver Returns a bool.
	 * @return void
	 */
	public function set_advanced_resolver( callable $resolver ) {
		$this->advanced_resolver = $resolver;
	}

	/**
	 * Logs a verbose, "Advanced"-only entry. No-op when the Advanced level is off.
	 *
	 * @param mixed  $message     Log message, Exception, or WP_Error.
	 * @param array  $log_context Additional log context.
	 * @param string $log_type    Log level/type. Defaults to 'ADVANCED'.
	 * @return bool
	 */
	public function log_advanced( $message = '', array $log_context = array(), string $log_type = 'ADVANCED' ): bool {
		$is_advanced = null !== $this->advanced_resolver
			? (bool) call_user_func( $this->advanced_resolver )
			: '' !== $this->advanced_option && in_array( $this->advanced_option, (array) get_option( $this->advanced_option, array() ), true );

		if ( ! $is_advanced ) {
			return false;
		}

		return $this->log( $message, $log_type, $log_context );
	}

	/**
	 * Writes one entry to the daily, one-file-per-severity JSONL storage. Unwraps an Exception/WP_Error automatically.
	 *
	 * @param mixed  $message     Log message, Exception, or WP_Error.
	 * @param string $log_type    Log level/type, e.g. 'INFO', 'WARNING', 'ERROR'.
	 * @param array  $log_context Additional log context.
	 * @return bool
	 */
	public function log( $message = '', string $log_type = 'INFO', array $log_context = array() ): bool {
		if ( '' !== $this->enabled_option && empty( get_option( $this->enabled_option ) ) ) {
			return false;
		}

		if ( $message instanceof \Exception ) {
			$log_type    = 'EXCEPTION';
			$log_context = array_merge(
				$log_context,
				array(
					'exception_code'  => $message->getCode(),
					'exception_file'  => $message->getFile(),
					'exception_line'  => $message->getLine(),
					'exception_trace' => $message->getTraceAsString(),
				)
			);
			$message     = $message->getMessage();
		} elseif ( $message instanceof \WP_Error ) {
			$log_type    = 'WP_ERROR';
			$log_context = array_merge(
				$log_context,
				array(
					'error_code' => $message->get_error_code(),
					'error_data' => $message->get_error_data(),
				)
			);
			$message     = $message->get_error_message();
		}

		$log_context = $this->merge_db_error( $log_context );
		$severity    = $this->normalize_severity( $log_type );
		$dir         = $this->ensure_daily_dir( gmdate( 'Y-m-d' ) );

		if ( '' === $dir ) {
			return false;
		}

		$this->trim_if_oversized( $dir . '/' . $severity . '.log' );

		return $this->append(
			$dir . '/' . $severity . '.log',
			array(
				'plugin'  => $this->plugin_id,
				'message' => is_scalar( $message ) ? (string) $message : wp_json_encode( $message ),
				'context' => $log_context,
			),
			$severity
		);
	}

	/**
	 * Drops the oldest half of a log file once it passes the size cap.
	 *
	 * @param string $path Log file path.
	 * @return void
	 */
	private function trim_if_oversized( string $path ) {
		if ( ! file_exists( $path ) || filesize( $path ) <= $this->max_bytes ) {
			return;
		}

		$content = file_get_contents( $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_read.file_get_contents -- local debug log, not a remote URL.
		$lines   = explode( "\n", $content );

		file_put_contents( $path, implode( "\n", array_slice( $lines, intdiv( count( $lines ), 2 ) ) ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- local debug log, not a remote URL.
	}

	/**
	 * Adds the last DB error/query to the log context, if there was one.
	 *
	 * @param array $log_context Additional log context.
	 * @return array
	 */
	private function merge_db_error( array $log_context ): array {
		global $wpdb;

		if ( ! empty( $wpdb->last_error ) ) {
			$log_context['db_error'] = $wpdb->last_error;
			$log_context['db_query'] = $wpdb->last_query;
		}

		return $log_context;
	}

	/**
	 * Maps a legacy log type onto one of the eight daily-storage severities, defaulting to 'info'.
	 *
	 * @param string $log_type Log level/type.
	 * @return string
	 */
	private function normalize_severity( string $log_type ): string {
		$log_type = strtolower( $log_type );

		if ( in_array( $log_type, self::SEVERITIES, true ) ) {
			return $log_type;
		}

		$map = array(
			'exception' => 'error',
			'wp_error'  => 'error',
			'advanced'  => 'debug',
		);

		return $map[ $log_type ] ?? 'info';
	}

	/**
	 * Absolute path of the daily storage's root folder (no date/severity), without creating anything.
	 *
	 * @return string Empty string when the uploads folder cannot be used.
	 */
	public function daily_logs_root(): string {
		$uploads = wp_upload_dir( null, false );

		if ( ! empty( $uploads['error'] ) ) {
			return '';
		}

		return trailingslashit( $uploads['basedir'] ) . 'vulolabs-logs/' . $this->plugin_id;
	}

	/**
	 * Creates a folder and its index.html/.htaccess protection files if needed.
	 *
	 * @param string $dir Absolute folder path.
	 * @return string The same $dir, for chaining.
	 */
	private function protect_dir( string $dir ): string {
		if ( ! is_dir( $dir ) ) {
			wp_mkdir_p( $dir );
		}

		if ( ! file_exists( $dir . '/index.html' ) ) {
			file_put_contents( $dir . '/index.html', '' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- one-off placeholder file.
		}

		if ( ! file_exists( $dir . '/.htaccess' ) ) {
			file_put_contents( $dir . '/.htaccess', 'deny from all' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- one-off access rule.
		}

		return $dir;
	}

	/**
	 * Absolute path of one date's folder, creating it and its protection files if needed.
	 *
	 * @param string $date `Y-m-d`.
	 * @return string Empty string when the uploads folder cannot be used.
	 */
	private function ensure_daily_dir( string $date ): string {
		$root = $this->daily_logs_root();

		return '' !== $root ? $this->protect_dir( $root . '/' . $date ) : '';
	}

	/**
	 * Inclusive list of `Y-m-d` dates between $from and $to (swapped if reversed), capped at 400.
	 *
	 * @param string $from `Y-m-d`.
	 * @param string $to   `Y-m-d`.
	 * @return string[]
	 */
	private function date_range( string $from, string $to ): array {
		$from_ts = strtotime( $from . ' 00:00:00' ) ?: time();
		$to_ts   = strtotime( $to . ' 00:00:00' ) ?: time();

		if ( $from_ts > $to_ts ) {
			$swap    = $from_ts;
			$from_ts = $to_ts;
			$to_ts   = $swap;
		}

		$dates = array();
		$count = 0;

		for ( $cursor = $from_ts; $cursor <= $to_ts && $count < 400; $cursor += DAY_IN_SECONDS, $count++ ) {
			$dates[] = gmdate( 'Y-m-d', $cursor );
		}

		return $dates;
	}

	/**
	 * Reads daily-storage entries across a date range, newest first.
	 *
	 * @param array $args { type, date_from, date_to, page, per_page }.
	 * @return array{ items: array[], total: int, page: int, per_page: int }
	 */
	public function read_logs( array $args = array() ): array {
		$type      = '' !== ( $args['type'] ?? '' ) ? strtolower( (string) $args['type'] ) : 'all';
		$date_from = '' !== ( $args['date_from'] ?? '' ) ? (string) $args['date_from'] : gmdate( 'Y-m-d', time() - DAY_IN_SECONDS * $this->retention_days );
		$date_to   = '' !== ( $args['date_to'] ?? '' ) ? (string) $args['date_to'] : gmdate( 'Y-m-d' );
		$page      = max( 1, (int) ( $args['page'] ?? 1 ) );
		$per_page  = min( 200, max( 1, (int) ( $args['per_page'] ?? 50 ) ) );

		$severities = 'all' === $type ? self::SEVERITIES : array( $this->normalize_severity( $type ) );
		$root       = $this->daily_logs_root();
		$entries    = array();

		if ( '' !== $root ) {
			foreach ( $this->date_range( $date_from, $date_to ) as $date ) {
				foreach ( $severities as $severity ) {
					$path = $root . '/' . $date . '/' . $severity . '.log';

					if ( ! is_readable( $path ) ) {
						continue;
					}

					foreach ( $this->read( $path, 1000 ) as $row ) {
						$entries[] = array(
							'type'      => strtoupper( $severity ),
							'timestamp' => (string) ( $row['time'] ?? '' ),
							'message'   => (string) ( $row['message'] ?? '' ),
							'raw'       => (string) wp_json_encode( $row ),
						);
					}
				}
			}
		}

		usort(
			$entries,
			static function ( $a, $b ) {
				return strcmp( (string) $b['timestamp'], (string) $a['timestamp'] );
			}
		);

		$total = count( $entries );

		return array(
			'items'    => array_slice( $entries, ( $page - 1 ) * $per_page, $per_page ),
			'total'    => $total,
			'page'     => $page,
			'per_page' => $per_page,
		);
	}

	/**
	 * Formats matching daily-storage entries as plain text lines, for the download endpoint.
	 *
	 * @param array $args { type, date_from, date_to }.
	 * @return string
	 */
	public function download_logs( array $args = array() ): string {
		$args['page']     = 1;
		$args['per_page'] = 100000;

		$lines = array();

		foreach ( $this->read_logs( $args )['items'] as $item ) {
			$lines[] = sprintf( '[%1$s] %2$s: %3$s', $item['timestamp'], $item['type'], $item['message'] );
		}

		return implode( "\n", $lines ) . "\n";
	}

	/**
	 * Deletes matching daily-storage severity files, leaving unrelated dates/severities untouched. Removes a date folder once empty.
	 *
	 * @param array $args { type, date_from, date_to }.
	 * @return array{ deleted_files: int }
	 */
	public function delete_logs( array $args = array() ): array {
		$type      = '' !== ( $args['type'] ?? '' ) ? strtolower( (string) $args['type'] ) : 'all';
		$date_from = '' !== ( $args['date_from'] ?? '' ) ? (string) $args['date_from'] : '0000-00-00';
		$date_to   = '' !== ( $args['date_to'] ?? '' ) ? (string) $args['date_to'] : gmdate( 'Y-m-d' );

		$severities = 'all' === $type ? self::SEVERITIES : array( $this->normalize_severity( $type ) );
		$root       = $this->daily_logs_root();

		if ( '' === $root || ! is_dir( $root ) ) {
			return array( 'deleted_files' => 0 );
		}

		$deleted   = 0;
		$date_dirs = @scandir( $root ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- the plugin's own log root; a transient read failure must not fatal.

		if ( false === $date_dirs ) {
			return array( 'deleted_files' => 0 );
		}

		foreach ( $date_dirs as $date ) {
			if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $date ) || $date < $date_from || $date > $date_to ) {
				continue;
			}

			foreach ( $severities as $severity ) {
				$path = $root . '/' . $date . '/' . $severity . '.log';

				if ( file_exists( $path ) ) {
					wp_delete_file( $path );
					++$deleted;
				}
			}

			$remaining = array_diff( (array) @scandir( $root . '/' . $date ), array( '.', '..', 'index.html', '.htaccess' ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- best-effort emptiness check, not required for correctness.

			if ( empty( $remaining ) ) {
				wp_delete_file( $root . '/' . $date . '/index.html' );
				wp_delete_file( $root . '/' . $date . '/.htaccess' );
				@rmdir( $root . '/' . $date ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- best-effort folder cleanup, not required for correctness.
			}
		}

		return array( 'deleted_files' => $deleted );
	}

	/**
	 * Registers values that must never appear in a log line, such as a storage secret in use.
	 *
	 * @param string[] $secrets Secret values.
	 * @return void
	 */
	public function hide( array $secrets ) {
		$this->secrets = array_values( array_unique( array_merge( $this->secrets, array_filter( array_map( 'strval', $secrets ) ) ) ) );
	}

	/**
	 * Scrubs arbitrary text the same way a logged `message` field is scrubbed.
	 *
	 * @param string $text Raw text.
	 * @return string
	 */
	public function scrub( string $text ): string {
		return self::scrub_text( $text, $this->secrets );
	}

	/**
	 * Removes anything that looks like a credential, and shortens absolute paths to relative ones.
	 *
	 * @param string   $text    Raw text (a provider response, a PHP error...).
	 * @param string[] $secrets Known secret values to remove verbatim.
	 * @return string
	 */
	public static function scrub_text( $text, array $secrets = array() ) {
		$text = (string) $text;

		foreach ( $secrets as $secret ) {
			$secret = (string) $secret;

			if ( strlen( $secret ) >= 4 ) {
				$text = str_replace( $secret, '[redacted]', $text );
			}
		}

		// Auth headers, signatures, and key/token/password pairs.
		$text = preg_replace( '/(authorization\s*[:=]\s*)(?:(?:basic|bearer|aws4-hmac-sha256)\s+)?[^\s,]{4,}/i', '$1[redacted]', $text );
		$text = preg_replace( '/((?:x-amz-signature|x-amz-credential|signature|credential)=)[^\s&"\']{4,}/i', '$1[redacted]', $text );
		$text = preg_replace( '/((?:api[_-]?key|api[_-]?secret|secret[_-]?key|access[_-]?key|auth[_-]?token|access[_-]?token|password|passwd|passphrase|private[_-]?key|secret)["\']?\s*[:=]\s*["\']?)[^\s"\'&,}<]{4,}/i', '$1[redacted]', $text );
		$text = preg_replace( '/-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----/s', '[redacted private key]', $text );

		return trim( self::relative_paths( wp_strip_all_tags( (string) $text ) ) );
	}

	/**
	 * Replaces the server's absolute WordPress paths with short labels, so a log line does not
	 * reveal where the site lives on disk.
	 *
	 * @param string $text Text that may contain paths.
	 * @return string
	 */
	public static function relative_paths( $text ) {
		$roots = array();

		if ( defined( 'WP_CONTENT_DIR' ) ) {
			$roots[ wp_normalize_path( WP_CONTENT_DIR ) ] = 'wp-content';
		}

		if ( defined( 'ABSPATH' ) ) {
			$roots[ untrailingslashit( wp_normalize_path( ABSPATH ) ) ] = '[site]';
		}

		foreach ( $roots as $root => $label ) {
			if ( strlen( $root ) > 1 ) {
				$text = str_replace( $root, $label, (string) $text );
			}
		}

		return (string) $text;
	}

	/**
	 * Appends one JSON line to a caller-chosen path, scrubbing any `message` field first.
	 *
	 * @param string $path   Absolute file path to append to.
	 * @param array  $fields Arbitrary fields merged into `time` and a normalized `level`.
	 * @param string $level  info, warning or error.
	 * @return bool
	 */
	public function append( string $path, array $fields, string $level = 'info' ): bool {
		if ( isset( $fields['message'] ) ) {
			$fields['message'] = self::scrub_text( $fields['message'], $this->secrets );
		}

		$line = wp_json_encode(
			array_merge(
				array(
					'time'  => gmdate( 'Y-m-d H:i:s' ),
					'level' => in_array( $level, self::SEVERITIES, true ) ? $level : 'info',
				),
				$fields
			)
		);

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents, WordPress.PHP.NoSilencedErrors.Discouraged -- appending to the plugin's own log; a transient write failure here must not fatal.
		return false !== @file_put_contents( $path, $line . "\n", FILE_APPEND | LOCK_EX );
	}

	/**
	 * Reads JSON-per-line log entries from a caller-chosen path, newest first.
	 *
	 * @param string $path  Absolute file path.
	 * @param int    $limit Most lines to return.
	 * @param string $level Only this level, or '' for all.
	 * @return array[]
	 */
	public function read( string $path, int $limit = 200, string $level = '' ): array {
		if ( ! is_readable( $path ) ) {
			return array();
		}

		$size   = (int) filesize( $path );
		$handle = fopen( $path, 'rb' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fopen

		if ( ! $handle ) {
			return array();
		}

		// Only the tail is needed.
		if ( $size > $this->max_bytes ) {
			fseek( $handle, -$this->max_bytes, SEEK_END );
			fgets( $handle );
		}

		$rows = array();

		while ( false !== ( $line = fgets( $handle ) ) ) { // phpcs:ignore Generic.CodeAnalysis.AssignmentInCondition.FoundInWhileCondition, WordPress.CodeAnalysis.AssignmentInCondition.FoundInWhileCondition
			$row = json_decode( $line, true );

			if ( is_array( $row ) && isset( $row['time'] ) && ( '' === $level || ( $row['level'] ?? '' ) === $level ) ) {
				$rows[] = $row;
			}
		}

		fclose( $handle ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fclose

		return array_slice( array_reverse( $rows ), 0, max( 1, $limit ) );
	}

	/**
	 * Drops JSON-per-line rows older than a cutoff timestamp, rewriting the file.
	 *
	 * @param string $path   Absolute file path.
	 * @param string $cutoff Rows with a `time` before this (UTC `Y-m-d H:i:s`) are dropped.
	 * @return void
	 */
	public function prune( string $path, string $cutoff ) {
		if ( ! is_readable( $path ) ) {
			return;
		}

		$kept = array();

		foreach ( array_reverse( $this->read( $path, 5000 ) ) as $row ) {
			if ( (string) $row['time'] >= $cutoff ) {
				$kept[] = wp_json_encode( $row );
			}
		}

		$this->write_atomic( $path, $kept ? implode( "\n", $kept ) . "\n" : '' );
	}

	/**
	 * Deletes a log file at a caller-chosen path (the JSON-per-line shape).
	 *
	 * @param string $path Absolute file path.
	 * @return void
	 */
	public function clear_path( string $path ) {
		if ( file_exists( $path ) ) {
			wp_delete_file( $path );
		}
	}

	/**
	 * Overwrites a file's contents without ever leaving it half-written.
	 *
	 * @param string $path    Absolute file path.
	 * @param string $content New contents.
	 * @return bool
	 */
	private function write_atomic( string $path, string $content ): bool {
		$tmp = $path . '.tmp';

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- atomic local write via rename(), not a remote URL.
		if ( false === file_put_contents( $tmp, $content, LOCK_EX ) ) {
			return false;
		}

		return rename( $tmp, $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rename
	}
}
