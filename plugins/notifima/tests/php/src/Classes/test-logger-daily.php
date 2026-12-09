<?php
/**
 * Tests for VuloLabs\Logging\Logger's daily, one-file-per-severity JSONL storage mode, as used by
 * Notifima()->logger.
 *
 * @package Notifima
 */

use VuloLabs\Logging\Logger;
use VuloLabs\Logging\LogCleanup;

/**
 * Covers Logger's `$daily = true` storage: lazy per-severity file creation, one folder per
 * calendar day, type/date-range filtering, pagination, selective deletion, and LogCleanup's
 * retention sweep - all scoped to a throwaway plugin id so these tests never touch Notifima's
 * own real log files.
 */
class Notifima_Logger_Daily_Test extends WP_UnitTestCase {

    /**
     * A Logger instance in daily mode, under a throwaway plugin id unique to this test run.
     *
     * @var Logger
     */
    private $logger;

    /**
     * Set up a fresh daily-mode Logger before each test.
     *
     * @return void
     */
    public function set_up() {
        parent::set_up();
        $this->logger = new Logger( 'notifima-logger-test', 524288, '', '', 'notifima-logger-test' );
    }

    /**
     * Removes the throwaway plugin's whole daily-logs folder after each test.
     *
     * @return void
     */
    public function tear_down() {
        $root = $this->logger->daily_logs_root();

        if ( '' !== $root && is_dir( $root ) ) {
            $this->rrmdir( $root );
        }

        parent::tear_down();
    }

    /**
     * Recursively deletes a directory - test cleanup only.
     *
     * @param string $dir Absolute path.
     * @return void
     */
    private function rrmdir( string $dir ) {
        foreach ( array_diff( scandir( $dir ), array( '.', '..' ) ) as $item ) {
            $path = $dir . '/' . $item;
            is_dir( $path ) ? $this->rrmdir( $path ) : unlink( $path );
        }
        rmdir( $dir );
    }

    /**
     * Each severity writes its own file, and files are created lazily - nothing exists before
     * the first entry at that severity arrives.
     *
     * @return void
     */
    public function test_each_severity_creates_its_own_file_lazily() {
        $root  = $this->logger->daily_logs_root();
        $today = gmdate( 'Y-m-d' );

        $this->assertFalse( is_dir( $root . '/' . $today ), 'No date folder should exist before any entry is logged.' );

        $this->logger->log( 'first info entry', 'INFO' );

        $this->assertTrue( file_exists( $root . '/' . $today . '/info.log' ) );
        $this->assertFalse( file_exists( $root . '/' . $today . '/error.log' ), 'error.log must not be created just because info.log was.' );

        $this->logger->log( 'first error entry', 'ERROR' );

        $this->assertTrue( file_exists( $root . '/' . $today . '/error.log' ) );
    }

    /**
     * Each logged entry is one valid JSON object per line.
     *
     * @return void
     */
    public function test_jsonl_records_are_valid_json() {
        $this->logger->log( 'a warning', 'WARNING', array( 'order_id' => 42 ) );

        $path = $this->logger->daily_logs_root() . '/' . gmdate( 'Y-m-d' ) . '/warning.log';
        $line = trim( file_get_contents( $path ) );
        $row  = json_decode( $line, true );

        $this->assertIsArray( $row );
        $this->assertSame( 'warning', $row['level'] );
        $this->assertSame( 'a warning', $row['message'] );
        $this->assertArrayHasKey( 'time', $row );
    }

    /**
     * Filtering by "all" returns every severity merged; a specific severity returns only its own entries.
     *
     * @return void
     */
    public function test_type_filtering_reads_only_the_matching_severity() {
        $this->logger->log( 'info one', 'INFO' );
        $this->logger->log( 'error one', 'ERROR' );
        $this->logger->log( 'error two', 'ERROR' );

        $all = $this->logger->read_logs( array( 'type' => 'all' ) );
        $this->assertSame( 3, $all['total'] );

        $errors = $this->logger->read_logs( array( 'type' => 'error' ) );
        $this->assertSame( 2, $errors['total'] );

        foreach ( $errors['items'] as $item ) {
            $this->assertSame( 'ERROR', $item['type'] );
        }
    }

    /**
     * Pagination returns the requested page size and total count.
     *
     * @return void
     */
    public function test_pagination() {
        for ( $i = 0; $i < 5; $i++ ) {
            $this->logger->log( 'entry ' . $i, 'INFO' );
        }

        $page = $this->logger->read_logs(
            array(
                'type'     => 'all',
                'page'     => 2,
                'per_page' => 2,
            )
        );

        $this->assertSame( 5, $page['total'] );
        $this->assertCount( 2, $page['items'] );
        $this->assertSame( 2, $page['page'] );
    }

    /**
     * Deleting one severity leaves every other severity's entries untouched.
     *
     * @return void
     */
    public function test_selective_deletion_preserves_unrelated_severities() {
        $this->logger->log( 'keep me', 'INFO' );
        $this->logger->log( 'delete me', 'ERROR' );

        $result = $this->logger->delete_logs( array( 'type' => 'error' ) );

        $this->assertSame( 1, $result['deleted_files'] );
        $this->assertSame( 0, $this->logger->read_logs( array( 'type' => 'error' ) )['total'] );
        $this->assertSame( 1, $this->logger->read_logs( array( 'type' => 'info' ) )['total'] );
    }

    /**
     * LogCleanup's retention sweep removes a date folder past the retention window but leaves
     * today's folder (and anything inside the window) in place.
     *
     * @return void
     */
    public function test_log_cleanup_removes_only_expired_dates() {
        $root = $this->logger->daily_logs_root();

        $expired_date = gmdate( 'Y-m-d', time() - 40 * DAY_IN_SECONDS );
        wp_mkdir_p( $root . '/' . $expired_date );
        file_put_contents( $root . '/' . $expired_date . '/info.log', wp_json_encode( array( 'time' => 'x', 'level' => 'info', 'message' => 'old' ) ) . "\n" );

        $this->logger->log( 'today entry', 'INFO' );

        $cleanup = new LogCleanup( $this->logger, 30 );
        $cleanup->run();

        $this->assertFalse( is_dir( $root . '/' . $expired_date ), 'A date folder past the retention window must be removed.' );
        $this->assertTrue( is_dir( $root . '/' . gmdate( 'Y-m-d' ) ), "Today's folder must survive the retention sweep." );
    }
}
