<?php
/**
 * Logger class file.
 *
 * @package VuloLabs\Logging
 */

namespace VuloLabs\Logging;

defined( 'ABSPATH' ) || exit;

/**
 * A plain-file debug log, one per plugin: timestamped, levelled entries, protected from
 * direct web access, trimmed once it grows past a size cap. One instance per consuming plugin.
 *
 * Also carries a second, independent log shape: JSON-per-line entries at a caller-chosen path
 * (`append()`/`read()`/`prune()`/`clear_path()`), for a plugin with its own private storage
 * folder (e.g. a backup vault) that wants structured, levelled entries there instead of in the
 * uploads-folder text file above. Plus static text-redaction helpers (`scrub_text()`,
 * `relative_paths()`) for callers that need to scrub text outside of a log line entirely, e.g.
 * an error message shown in a REST response.
 */
class Logger {

	/**
	 * Plugin slug, used for the option names and the uploads subfolder.
	 *
	 * @var string
	 */
	private $slug;

	/**
	 * Largest size the log may reach, in bytes, before the oldest half is dropped.
	 *
	 * @var int
	 */
	private $max_bytes;

	/**
	 * Option holding the random part of the log file name.
	 *
	 * @var string
	 */
	private $file_option;

	/**
	 * Option gating whether writes actually happen.
	 *
	 * @var string
	 */
	private $enabled_option;

	/**
	 * Checkbox-array option gating the "Advanced" verbosity level. Stored as an array containing
	 * the option name itself when on, empty array when off - the same convention zyra's own
	 * toggle checkbox field uses. Empty string means the plugin has no advanced level at all.
	 *
	 * @var string
	 */
	private $advanced_option;

	/**
	 * Resolves is_advanced() for a plugin whose settings aren't a flat WP option - e.g. one field
	 * nested inside a per-tab settings array, read through the plugin's own settings helper.
	 * Takes priority over $advanced_option when set.
	 *
	 * @var callable|null
	 */
	private $advanced_resolver;

	/**
	 * Uploads subfolder name.
	 *
	 * @var string
	 */
	private $dir_name;

	/**
	 * Secret values to remove from anything scrubbed or appended as JSON, e.g. a storage secret
	 * in use. Only relevant to the JSON-per-line log shape below.
	 *
	 * @var string[]
	 */
	private $secrets = array();

	/**
	 * Constructor.
	 *
	 * @param string $slug           Plugin slug - used for the option prefix (and the uploads subfolder, unless $dir_name is given).
	 * @param int    $max_bytes      Size cap in bytes before the oldest half of the log is dropped.
	 * @param string $enabled_option  Option name gating whether log() actually writes. Empty string means always on.
	 * @param string $dir_name        Uploads subfolder name. Defaults to `{slug}-logs`; pass an existing plugin's own folder name to keep its current log file in place.
	 * @param string $advanced_option Checkbox-array option name gating is_advanced()/log_advanced(). Empty string (the default) means the plugin has no Advanced level.
	 */
	public function __construct( string $slug, int $max_bytes = 524288, string $enabled_option = '', string $dir_name = '', string $advanced_option = '' ) {
		$this->slug            = $slug;
		$this->max_bytes       = $max_bytes;
		$this->file_option     = $slug . '_log_file';
		$this->enabled_option  = $enabled_option;
		$this->dir_name        = '' !== $dir_name ? $dir_name : $slug . '-logs';
		$this->advanced_option   = $advanced_option;
		$this->advanced_resolver = null;
	}

	/**
	 * Registers how to resolve whether the "Advanced" verbosity level is switched on, for a plugin
	 * whose "Advanced" toggle lives nested inside its own per-tab settings array rather than as a
	 * flat WP option - e.g.
	 * `fn() => in_array( 'notifima_adv_log', Notifima()->setting->get_setting( 'notifima_adv_log', array() ), true )`.
	 *
	 * @param callable $resolver Returns a bool.
	 * @return void
	 */
	public function set_advanced_resolver( callable $resolver ) {
		$this->advanced_resolver = $resolver;
	}

	/**
	 * Logs a verbose, "Advanced"-only entry - e.g. the full request/response of a call to an
	 * external API a plugin integrates with, not just its usual messages and errors. A no-op when
	 * the Advanced level is off, so call sites can log unconditionally without their own gating.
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
	 * Absolute path of the logs folder, creating it and its protection files if needed.
	 *
	 * @return string Empty string when the uploads folder cannot be used.
	 */
	private function dir(): string {
		$uploads = wp_upload_dir( null, false );

		if ( ! empty( $uploads['error'] ) ) {
			return '';
		}

		$dir = trailingslashit( $uploads['basedir'] ) . $this->dir_name;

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
	 * Absolute path of the log file itself, creating its random name on first use.
	 *
	 * @return string Empty string when the logs folder isn't usable.
	 */
	public function path(): string {
		$dir = $this->dir();

		if ( '' === $dir ) {
			return '';
		}

		$filename = get_option( $this->file_option );

		if ( ! $filename ) {
			$filename = uniqid( 'error' ) . '.txt';
			update_option( $this->file_option, $filename );
		}

		return $dir . '/' . $filename;
	}

	/**
	 * Writes one entry to the log, in the same multi-line, context-rich shape every plugin's
	 * own prior `Util::log()` used (so the zyra LogViewerInput's regex-based line parsing, and
	 * anyone reading the raw file, sees the same thing they always did): one line per piece of
	 * metadata (type, timestamp, file, line, stack, any extra context), then the message itself.
	 * An Exception or WP_Error is unwrapped into that same metadata shape automatically.
	 *
	 * @param mixed  $message Log message, Exception, or WP_Error.
	 * @param string $log_type Log level/type, e.g. 'INFO', 'WARNING', 'ERROR'.
	 * @param array  $log_context Additional log context.
	 * @return bool
	 */
	public function log( $message = '', string $log_type = 'INFO', array $log_context = array() ): bool {
		global $wpdb;

		if ( '' !== $this->enabled_option && empty( get_option( $this->enabled_option ) ) ) {
			return false;
		}

		$path = $this->path();

		if ( '' === $path ) {
			return false;
		}

		if ( $message instanceof \Exception ) {
			$log_type    = 'EXCEPTION';
			$log_context = array_merge(
				$log_context,
				array(
					'exception_message' => $message->getMessage(),
					'exception_code'    => $message->getCode(),
					'exception_file'    => $message->getFile(),
					'exception_line'    => $message->getLine(),
					'exception_trace'   => $message->getTraceAsString(),
				)
			);
			$message     = 'Exception occurred';
		} elseif ( $message instanceof \WP_Error ) {
			$log_type    = 'WP_ERROR';
			$log_context = array_merge(
				$log_context,
				array(
					'error_code'    => $message->get_error_code(),
					'error_message' => $message->get_error_message(),
					'error_data'    => $message->get_error_data(),
				)
			);
			$message     = 'WP_Error occurred';
		}

		if ( ! empty( $wpdb->last_error ) ) {
			$log_context['db_error'] = $wpdb->last_error;
			$log_context['db_query'] = $wpdb->last_query;
		}

		$backtrace = debug_backtrace( DEBUG_BACKTRACE_IGNORE_ARGS, 2 ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_debug_backtrace -- deliberate, used only for the debug log's own caller metadata.
		$caller    = $backtrace[1] ?? array();
		$timestamp = current_time( 'mysql' );

		$log_metadata = array_merge(
			array(
				'type'      => $log_type,
				'timestamp' => $timestamp,
				'file'      => $caller['file'] ?? '',
				'line'      => $caller['line'] ?? '',
				'stack'     => wp_debug_backtrace_summary(),
			),
			$log_context
		);

		$log_lines = array();

		foreach ( $log_metadata as $context_key => $context_value ) {
			if ( ! is_scalar( $context_value ) ) {
				$context_value = wp_json_encode( $context_value );
			}

			$log_lines[] = sprintf( '%1$s : %2$s: %3$s', $timestamp, $context_key, trim( (string) $context_value ) );
		}

		$formatted_message = is_scalar( $message ) ? trim( (string) $message ) : wp_json_encode( $message );

		$log_lines[] = sprintf( '%1$s : message: %2$s', $timestamp, trim( $formatted_message ) );

		$this->trim_if_oversized( $path );

		$existing = file_exists( $path ) ? file_get_contents( $path ) : ''; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_read.file_get_contents -- local debug log, not a remote URL.
		$entry    = implode( PHP_EOL, $log_lines ) . PHP_EOL;

		if ( ! empty( $existing ) ) {
			$entry = PHP_EOL . $entry;
		}

		return false !== file_put_contents( $path, $existing . $entry ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- debug log, not a remote URL.
	}

	/**
	 * Drops the oldest half of the log once it passes the size cap.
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
	 * Returns up to $limit log lines, newest first.
	 *
	 * @param int $limit Maximum number of lines to return.
	 * @return string[]
	 */
	public function tail( int $limit = 100 ): array {
		$path = $this->path();

		if ( '' === $path || ! file_exists( $path ) ) {
			return array();
		}

		$content = file_get_contents( $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_read.file_get_contents -- local debug log, not a remote URL.

		if ( empty( $content ) ) {
			return array();
		}

		$lines = array_filter( explode( "\n", $content ) );

		return array_reverse( array_slice( $lines, -$limit ) );
	}

	/**
	 * Returns up to $limit log entries as structured rows (type, timestamp, and the raw lines that
	 * made up the entry), newest first, optionally filtered by type and/or a timestamp range - for a
	 * Logs tab with a type dropdown and a date range, the way WooCommerce's own log viewer filters.
	 *
	 * @param int    $limit     Maximum number of entries to return, after filtering.
	 * @param string $type      Only entries whose `type` line matches this (case-insensitive), or '' for all.
	 * @param string $date_from Only entries whose `timestamp` is on/after this (`Y-m-d`), or '' for no lower bound.
	 * @param string $date_to   Only entries whose `timestamp` is on/before this (`Y-m-d`), or '' for no upper bound.
	 * @return array[] Each entry: array{ type: string, timestamp: string, message: string, raw: string }.
	 */
	public function entries( int $limit = 100, string $type = '', string $date_from = '', string $date_to = '' ): array {
		$path = $this->path();

		if ( '' === $path || ! file_exists( $path ) ) {
			return array();
		}

		$content = file_get_contents( $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_read.file_get_contents -- local debug log, not a remote URL.

		if ( empty( $content ) ) {
			return array();
		}

		$blocks  = preg_split( "/\n{2,}/", trim( $content ) );
		$entries = array();

		foreach ( $blocks as $block ) {
			$block = trim( $block );

			if ( '' === $block ) {
				continue;
			}

			$entry = array(
				'type'      => '',
				'timestamp' => '',
				'message'   => '',
				'raw'       => $block,
			);

			foreach ( explode( "\n", $block ) as $line ) {
				if ( preg_match( '/^(.*?) : (type|timestamp|message): (.*)$/', $line, $m ) ) {
					if ( '' === $entry['timestamp'] ) {
						$entry['timestamp'] = trim( $m[1] );
					}

					$entry[ $m[2] ] = trim( $m[3] );
				}
			}

			if ( '' !== $type && 0 !== strcasecmp( $entry['type'], $type ) ) {
				continue;
			}

			$entry_date = substr( $entry['timestamp'], 0, 10 );

			if ( '' !== $date_from && $entry_date < $date_from ) {
				continue;
			}

			if ( '' !== $date_to && $entry_date > $date_to ) {
				continue;
			}

			$entries[] = $entry;
		}

		return array_slice( array_reverse( $entries ), 0, max( 1, $limit ) );
	}

	/**
	 * Deletes the log file and forgets its filename.
	 *
	 * @return void
	 */
	public function clear() {
		$path = $this->path();

		if ( '' !== $path && file_exists( $path ) ) {
			wp_delete_file( $path );
		}

		delete_option( $this->file_option );
	}

	/**
	 * Current log file's basename, for the download endpoint.
	 *
	 * @return string
	 */
	public function filename(): string {
		return (string) get_option( $this->file_option, '' );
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
	 * Scrubs arbitrary text the same way a logged `message` field is scrubbed - for callers that
	 * reuse the registered secrets outside of a log line, e.g. a failure notification email.
	 *
	 * @param string $text Raw text.
	 * @return string
	 */
	public function scrub( string $text ): string {
		return self::scrub_text( $text, $this->secrets );
	}

	/**
	 * Removes anything that looks like a credential, and shortens absolute paths to ones relative to
	 * the WordPress folder. Static so callers without a Logger instance (e.g. formatting an error
	 * message for display, not for a log line) can scrub text too.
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

		// Authorization headers, signatures, and key/token/password pairs in query strings, XML or JSON.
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
	 * Appends one JSON line to a caller-chosen path. Any `message` field is scrubbed of secrets
	 * and markup first.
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
					'level' => in_array( $level, array( 'warning', 'error' ), true ) ? $level : 'info',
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

		// Only the tail is needed; a long log is not read whole.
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
	 * Deletes a log file at a caller-chosen path (the JSON-per-line shape; see `clear()` for the
	 * text-log shape's own file).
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
