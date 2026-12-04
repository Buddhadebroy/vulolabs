<?php
/**
 * MultiVendorX Promotions class file.
 *
 * @package MultiVendorX
 */

namespace MultiVendorX;

use VuloLabs\Engagement\Engagement;

defined( 'ABSPATH' ) || exit;
/**
 * MultiVendorX Promotions class.
 *
 * @class       MultiVendorX Promotions Class
 *
 * @version     PRODUCT_VERSION
 * @package     MultiVendorX
 * @author      MultiVendorX
 */
class Promotions {

    /**
     * Current free plugin version.
     *
     * @var string
     */
    private string $plugin_version;

    /**
     * Current Pro plugin version, if Pro is active.
     *
     * @var string
     */
    private string $pro_plugin_version;

    /**
     * Minimum free version Pro requires, if Pro is active and declares one.
     *
     * @var string
     */
    private string $required_free_version;

    /**
     * Constructor. Registers admin-notice hooks.
     */
    public function __construct() {
        $this->plugin_version        = MULTIVENDORX_PLUGIN_VERSION;
        $this->pro_plugin_version    = defined( 'MULTIVENDORX_PRO_PLUGIN_VERSION' ) ? MULTIVENDORX_PRO_PLUGIN_VERSION : '';
        $this->required_free_version = defined( 'MULTIVENDORX_REQUIRED_FREE_VERSION' ) ? MULTIVENDORX_REQUIRED_FREE_VERSION : '';

        if ( class_exists( Engagement::class ) ) {
            add_action( 'init', array( $this, 'request_free_pro_version_mismatch_notice' ) );
        }
    }

    /**
     * Requests a notice (through the shared Engagement Framework) when the installed Pro
     * plugin version is below the required minimum. Re-evaluated every request - once
     * dismissed, the framework's own per-id dismiss record keeps it hidden until either Pro is
     * updated (the condition itself goes false) or a different version pair makes it eligible
     * again with a new id below.
     */
    public function request_free_pro_version_mismatch_notice() {
        if ( ! is_admin() ) {
            return;
        }

        if (
            empty( $this->pro_plugin_version ) ||
            empty( $this->required_free_version ) ||
            version_compare( $this->plugin_version, $this->required_free_version, '<' ) ||
            version_compare( $this->pro_plugin_version, MULTIVENDORX_REQUIRED_PRO_VERSION, '>=' )
        ) {
            return;
        }

        Engagement::instance()->notices->request(
            array(
                'kind'    => 'notice',
                'id'      => 'multivendorx_free_pro_version_mismatch',
                'type'    => 'operational',
                'source'  => 'multivendorx',
                'content' => array(
                    'title'       => __( 'MultiVendorX Pro needs an update', 'multivendorx' ),
                    'description' => sprintf(
                        /* translators: %s: Minimum required MultiVendorX Pro version. */
                        __( 'This version of MultiVendorX needs MultiVendorX Pro %s or later. Update Pro to keep every feature working.', 'multivendorx' ),
                        MULTIVENDORX_REQUIRED_PRO_VERSION
                    ),
                    'layout'      => 'inline',
                ),
                'actions' => array(
                    array(
                        'id'    => 'update',
                        'label' => __( 'Update now', 'multivendorx' ),
                        'type'  => 'url',
                        'url'   => admin_url( 'plugins.php' ),
                    ),
                    array(
                        'id'    => 'dismiss',
                        'label' => __( 'Dismiss', 'multivendorx' ),
                        'type'  => 'dismiss',
                    ),
                ),
            )
        );
    }
}
