<?php
/**
 * Integration class file.
 *
 * @package MultiVendorX
 */

namespace MultiVendorX\Integrations\VuloForm;

use MultiVendorX\Utill;
use VuloLabs\Integrations\VuloFormIntegration;

defined( 'ABSPATH' ) || exit;

/**
 * Wires VuloForm in as the store registration form builder, when VuloForm happens to be active.
 * MultiVendorX never installs/activates VuloForm itself -- the plain "store name"/"store email"
 * registration fields work with no dependency on it; VuloForm is only needed to customize the
 * registration form further, and the Registration settings tab prompts to install it for that
 * rather than installing it silently. Legacy/applicant-field migration lives in the sibling
 * `Migration` class (triggered from `Install.php`'s `do_migration()`). This class only handles
 * the install-state localize data and turning a VuloForm submission into a store.
 *
 * No preview REST route here: the Registration settings tab (`zyra`'s `FormPreview`) fetches the
 * form's embed HTML straight from VuloForm's own public, cross-origin `/public/forms/{id}/embed`
 * endpoint. This class is only responsible for resolving/auto-creating the store registration
 * form id and the install-state check, both localized as plain values via
 * `get_admin_localize_data()` rather than fetched.
 */
class Integration extends VuloFormIntegration {

    /**
     * Integration constructor.
     */
    public function __construct() {
        new Templates();
        new LoginField();

        add_action( 'vuloform_submission_created', array( $this, 'maybe_register_store' ), 10, 4 );
    }

    /**
     * The install-state/form-id data the Registration settings tab's `FormPreview` needs,
     * localized into `appLocalizer` rather than fetched over REST.
     *
     * @return array {installed, plugin_url, can_activate, form_id}
     */
    public static function get_admin_localize_data() {
        return self::build_install_state( array( Migration::class, 'ensure_form' ) );
    }

    /**
     * @param int   $submission_id VuloForm submission id (unused -- matching is on form id).
     * @param array $values        Field key => submitted value.
     * @param array $form          The VuloForm form (id, title, status, schema, ...).
     * @param int   $user_id       `get_current_user_id()` as resolved by `PublicForms::submit()`
     *                             -- 0 unless the embed itself carried a `restNonce` (see
     *                             `Renderer::render()`/`registrationForm.tsx`'s `nonce` prop),
     *                             since VuloForm's submit request otherwise runs fully anonymous.
     * @return void
     */
    public function maybe_register_store( $submission_id, $values, $form, $user_id ) {
        $configured_form_id = (int) MultiVendorX()->setting->get_setting( 'vuloform_store_registration_form_id', 0 );

        if ( ! $configured_form_id || $configured_form_id !== (int) $form['id'] ) {
            return;
        }

        $body = array();

        foreach ( $values as $key => $value ) {
            $body[ $key ] = is_scalar( $value ) ? sanitize_text_field( (string) $value ) : $value;
        }

        MultiVendorX()->current_user    = wp_set_current_user( $user_id );
        MultiVendorX()->current_user_id = $user_id;

        $request = new \WP_REST_Request( 'POST', '/' . MultiVendorX()->rest_namespace . '/stores' );
        $request->set_header( 'X-WP-Nonce', wp_create_nonce( 'wp_rest' ) );
        // Matches the header the old FormViewer-based submission sent -- create_item() returns
        // the applicant's own existing registration data under this flag.
        $request->set_header( 'registrations', 'registrations' );
        $request->set_body_params( array( 'formData' => $body ) );

        $response = rest_do_request( $request );

        if ( $response->is_error() ) {
            Utill::log( $response->as_error() );
        }
    }
}
