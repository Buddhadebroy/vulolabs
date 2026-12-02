/* global enquiryFormData */
import './EnquiryForm.scss';
import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import axios from 'axios';
import { getApiLink } from '@zyra/core';
import { VuloFormEmbed } from 'zyra';

/**
 * Shown instead of the VuloForm embed when VuloForm isn't active (`enquiryFormData.vuloform.installed`
 * is false) or no form id has been resolved yet -- the same plain name/email fields the `Enquiries`
 * REST route recognizes on its own (`modules/Enquiry/Rest.php`'s `create_item()` switches on
 * `name`/`email` by key), posted straight to `enquiries` rather than going through a VuloForm
 * submission. VuloForm is only needed to add more fields (phone, a message box, file uploads, ...)
 * to this form.
 */
const DefaultEnquiryFields = ({
    productId,
    quantity,
    onSubmitted,
}: {
    productId: string;
    quantity: string;
    onSubmitted: () => void;
}) => {
    const [name, setName] = useState(
        enquiryFormData.default_placeholder.name ?? ''
    );
    const [email, setEmail] = useState(
        enquiryFormData.default_placeholder.email ?? ''
    );
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');

        axios({
            method: 'POST',
            url: getApiLink(enquiryFormData, 'enquiries'),
            headers: { 'X-WP-Nonce': enquiryFormData.nonce },
            data: { name, email, productId, quantity },
        })
            .then(onSubmitted)
            .catch(() =>
                setError(
                    enquiryFormData.error_strings.required ??
                        __(
                            'Your enquiry could not be sent. Please try again.',
                            'catalogx'
                        )
                )
            )
            .finally(() => setSubmitting(false));
    };

    return (
        <form
            className="woocommerce-form catalogx-default-enquiry-form"
            method="post"
            onSubmit={handleSubmit}
        >
            <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
                <label htmlFor="catalogx-enquiry-name">
                    {__('Name', 'catalogx')}
                    <span className="required">*</span>
                </label>
                <input
                    type="text"
                    id="catalogx-enquiry-name"
                    name="name"
                    className="input-text"
                    value={name}
                    required
                    onChange={(e) => setName(e.target.value)}
                />
            </p>
            <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
                <label htmlFor="catalogx-enquiry-email">
                    {__('Email', 'catalogx')}
                    <span className="required">*</span>
                </label>
                <input
                    type="email"
                    id="catalogx-enquiry-email"
                    name="email"
                    className="input-text"
                    value={email}
                    required
                    onChange={(e) => setEmail(e.target.value)}
                />
            </p>
            {error && (
                <ul className="woocommerce-error" role="alert">
                    <li>{error}</li>
                </ul>
            )}
            <p className="form-row">
                <button
                    type="submit"
                    className="woocommerce-Button woocommerce-button button"
                    disabled={submitting}
                >
                    {submitting
                        ? __('Please wait…', 'catalogx')
                        : __('Send enquiry', 'catalogx')}
                </button>
            </p>
        </form>
    );
};

const EnquiryForm = () => {
    const formData = enquiryFormData;

    const productId =
        document.querySelector<HTMLInputElement>('#product-id-for-enquiry')
            ?.value ?? '';

    const quantity =
        document.querySelector<HTMLInputElement>('.quantity .qty')?.value ??
        '1';

    const isPopup = document
        .getElementById('catalogx-modal')
        ?.classList.contains('popup-enable');

    const closePopup = () => {
        const modal = document.getElementById('catalogx-modal');

        if (modal) {
            modal.style.display = 'none';
        }
    };

    const handleSubmitted = () => {
        if (formData.redirect_url) {
            window.location.href = formData.redirect_url;
        } else {
            closePopup();
        }
    };

    return (
        <div className="form-wrapper">
            {isPopup && (
                <button
                    type="button"
                    className="close-icon"
                    aria-label={__('Close', 'catalogx')}
                    onClick={closePopup}
                >
                    ×
                </button>
            )}
            <div>{formData.content_before_form}</div>
            {formData.vuloform.installed && formData.vuloform.form_id > 0 ? (
                <VuloFormEmbed
                    formId={formData.vuloform.form_id}
                    apiUrl={formData.apiUrl}
                    className="catalogx-vuloform-embed"
                    fieldValues={{
                        product_id: productId,
                        quantity,
                    }}
                    onSubmitted={handleSubmitted}
                />
            ) : (
                <DefaultEnquiryFields
                    productId={productId}
                    quantity={quantity}
                    onSubmitted={handleSubmitted}
                />
            )}
            <div>{formData.content_after_form}</div>
        </div>
    );
};

export default EnquiryForm;
