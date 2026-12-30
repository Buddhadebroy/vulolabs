<?php
/**
 * Status class file
 *
 * @package MultiVendorX
 */

namespace MultiVendorX;

defined( 'ABSPATH' ) || exit;

/**
 * MultiVendorX Status.
 *
 * @class       Module class
 * @version     5.0.0
 * @author      MultiVendorX
 */
class Status {

    /**
     * Get system info.
     *
     * @return array
     */
    public static function get_system_info() {

        // Core debug data. A REST request does not load the admin files its functions come from.
        require_once ABSPATH . 'wp-admin/includes/file.php';
        require_once ABSPATH . 'wp-admin/includes/misc.php';
        require_once ABSPATH . 'wp-admin/includes/plugin.php';
        require_once ABSPATH . 'wp-admin/includes/update.php';

        if ( ! class_exists( 'WP_Site_Health' ) ) {
            require_once ABSPATH . 'wp-admin/includes/class-wp-site-health.php';
        }

        if ( ! class_exists( 'WP_Debug_Data' ) ) {
            require_once ABSPATH . 'wp-admin/includes/class-wp-debug-data.php';
        }

        $active_modules = MultiVendorX()->modules->get_active_modules() ?? array();

        $multivendorx = array(
            'label'  => esc_html__( 'MultiVendorX', 'dc-woocommerce-multi-vendor' ),
            'fields' => array(
                'version'        => array(
                    'label' => esc_html__( 'Version', 'dc-woocommerce-multi-vendor' ),
                    'value' => MultiVendorX()->version,
                ),
                'plugin_plan'    => array(
                    'label' => esc_html__( 'Plugin subscription plan', 'dc-woocommerce-multi-vendor' ),
                    'value' => apply_filters( 'multivendorx_current_subscription_plan', __( 'Free', 'dc-woocommerce-multi-vendor' ) ),
                ),
                'active_modules' => array(
                    'label' => esc_html__( 'Active modules', 'dc-woocommerce-multi-vendor' ),
                    'value' => ! empty( $active_modules ) ? implode( ', ', $active_modules ) : __( 'None', 'dc-woocommerce-multi-vendor' ),
                ),
            ),
        );

        $core_data = \WP_Debug_Data::debug_data();

        // Keep only relevant data.
        $core_data = array_intersect_key(
            $core_data,
            array_flip(
                array(
                    'wp-core',
                    'wp-dropins',
                    'wp-active-theme',
                    'wp-parent-theme',
                    'wp-mu-plugins',
                    'wp-plugins-active',
                    'wp-plugins-inactive',
                    'wp-server',
                    'wp-database',
                    'wp-constants',
                    'wp-filesystem',
                )
            )
        );

        // Prepend multivendorx data.
        $core_data = array( 'multivendorx' => $multivendorx ) + $core_data;

        return apply_filters( 'multivendorx_system_info_response', $core_data );
    }
}
