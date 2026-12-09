<?php
/**
 * LogCleanup class file.
 *
 * @package VuloLabs\Logging
 */

namespace VuloLabs\Logging;

defined( 'ABSPATH' ) || exit;

/**
 * One daily WP-Cron retention sweep for a plugin's daily, one-file-per-severity JSONL storage
 * (see Logger's `$daily` mode): deletes whole date folders older than the retention window,
 * leaving today's and recent logs untouched. One event per plugin, not one per log type or date -
 * manual deletion via LogsController is a separate action from this automatic sweep.
 */
class LogCleanup {

	/**
	 * The plugin's own Logger instance, already built with `$daily = true`.
	 *
	 * @var Logger
	 */
	private $logger;

	/**
	 * Days of daily storage to keep.
	 *
	 * @var int
	 */
	private $retention_days;

	/**
	 * This plugin's own cron hook name, so two plugins never collide and scheduling never
	 * duplicates the event.
	 *
	 * @var string
	 */
	private $cron_hook;

	/**
	 * Constructor.
	 *
	 * @param Logger $logger         The plugin's own Logger instance (must have been constructed with `$daily = true`).
	 * @param int    $retention_days Days of daily storage to keep before a date folder is deleted. Default 30.
	 */
	public function __construct( Logger $logger, int $retention_days = 30 ) {
		$this->logger         = $logger;
		$this->retention_days = max( 1, $retention_days );
		$this->cron_hook      = 'vulolabs_logging_cleanup_' . $logger->plugin_slug();
	}

	/**
	 * Hooks the sweep to this plugin's own cron event, and schedules that event once if it isn't
	 * already scheduled. Call on plugin activation (and on every request is harmless - the
	 * `wp_next_scheduled()` check prevents a duplicate event).
	 *
	 * @return void
	 */
	public function schedule() {
		add_action( $this->cron_hook, array( $this, 'run' ) );

		if ( ! wp_next_scheduled( $this->cron_hook ) ) {
			wp_schedule_event( time(), 'daily', $this->cron_hook );
		}
	}

	/**
	 * Unschedules this plugin's cron event. Call on plugin deactivation.
	 *
	 * @return void
	 */
	public function unschedule() {
		$timestamp = wp_next_scheduled( $this->cron_hook );

		if ( false !== $timestamp ) {
			wp_unschedule_event( $timestamp, $this->cron_hook );
		}
	}

	/**
	 * Deletes every date folder under the plugin's daily storage root older than the retention
	 * window. Today's and recent folders are left untouched; a folder with nothing left in it
	 * (after its severity files are gone) is removed.
	 *
	 * @return void
	 */
	public function run() {
		$root = $this->logger->daily_logs_root();

		if ( '' === $root || ! is_dir( $root ) ) {
			return;
		}

		$cutoff    = gmdate( 'Y-m-d', time() - DAY_IN_SECONDS * $this->retention_days );
		$date_dirs = @scandir( $root ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- the plugin's own log root; a transient read failure must not fatal the cron run.

		if ( false === $date_dirs ) {
			return;
		}

		foreach ( $date_dirs as $date ) {
			if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $date ) || $date >= $cutoff ) {
				continue;
			}

			$this->delete_dir( $root . '/' . $date );
		}
	}

	/**
	 * Deletes every file in a date folder, then the now-empty folder itself. Missing files or an
	 * unreadable folder are skipped, never fatal.
	 *
	 * @param string $dir Absolute folder path.
	 * @return void
	 */
	private function delete_dir( string $dir ) {
		$files = @scandir( $dir ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- best-effort cleanup, not required for correctness.

		if ( false === $files ) {
			return;
		}

		foreach ( $files as $file ) {
			if ( '.' === $file || '..' === $file ) {
				continue;
			}

			if ( file_exists( $dir . '/' . $file ) ) {
				wp_delete_file( $dir . '/' . $file );
			}
		}

		@rmdir( $dir ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- best-effort cleanup, not required for correctness.
	}
}
