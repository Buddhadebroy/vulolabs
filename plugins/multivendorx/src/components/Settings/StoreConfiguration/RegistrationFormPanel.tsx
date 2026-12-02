/* global appLocalizer */
import React from 'react';
import { __, sprintf } from '@wordpress/i18n';
import {
	CardComponent,
	FormGroupComponent,
	FormGroupWrapperComponent,
	NoticeComponent,
} from '@zyra/components';
import { TextInput } from '@zyra/inputs';
import { FormPreview, useVuloFormPreview } from 'zyra';
import '../../Popup/locked-preview.scss';

/**
 * Settings → Registration: when VuloForm isn't active, the registration form falls back to its
 * two built-in fields (store name, store email -- the only ones `Stores` REST actually requires)
 * rather than installing VuloForm to show a preview. One single form card: the two real fields on
 * top, then a dimmed sample of the extra fields VuloForm would add (`Templates::fields()`'s
 * description/phone/paypal_email/address), with the install/activate prompt floating over that
 * sample part -- same `mvx-locked*` dimmed-preview-plus-floating-card pattern as
 * `Popup/LockedPreview.tsx` uses for a locked page, reused here for a locked part of one form
 * instead of a whole page.
 */
const DefaultRegistrationFields: React.FC = () => (
	<>
		<NoticeComponent
			type="info"
			displayPosition="inline-notice"
			message={__(
				'MultiVendorX requires WooCommerce login/registration before a visitor can apply for a store -- applicants log in or create an account first. This step is always shown before the form on the frontend registration page.',
				'multivendorx'
			)}
		/>

		<CardComponent
			title={__('Registration form', 'multivendorx')}
			titleIcon="form"
			desc={__(
				'Store name and store email are collected by default.',
				'multivendorx'
			)}
		>
			<FormGroupWrapperComponent>
				<FormGroupComponent
					row
					label={__('Store name', 'multivendorx')}
				>
					<TextInput value="" disabled onChange={() => {}} />
				</FormGroupComponent>
				<FormGroupComponent
					row
					label={__('Store email', 'multivendorx')}
				>
					<TextInput value="" disabled onChange={() => {}} />
				</FormGroupComponent>
			</FormGroupWrapperComponent>

			<div className="mvx-locked" style={{ minHeight: '16rem' }}>
				<div
					className="mvx-locked-preview"
					style={{ maxHeight: '16rem' }}
					aria-hidden="true"
					{...({ inert: '' } as Record<string, unknown>)}
				>
					<FormGroupWrapperComponent>
						<FormGroupComponent
							row
							label={__('Store description', 'multivendorx')}
						>
							<TextInput value="" disabled onChange={() => {}} />
						</FormGroupComponent>
						<FormGroupComponent
							row
							label={__('Phone', 'multivendorx')}
						>
							<TextInput value="" disabled onChange={() => {}} />
						</FormGroupComponent>
						<FormGroupComponent
							row
							label={__('PayPal email', 'multivendorx')}
						>
							<TextInput value="" disabled onChange={() => {}} />
						</FormGroupComponent>
						<FormGroupComponent
							row
							label={__('Address', 'multivendorx')}
						>
							<TextInput value="" disabled onChange={() => {}} />
						</FormGroupComponent>
					</FormGroupWrapperComponent>
				</div>

				<div className="mvx-locked-overlay">
					<div className="mvx-locked-card">
						<span className="mvx-locked-icon" aria-hidden="true">
							<i className="adminfont-form" />
						</span>
						<h2>
							{__(
								'Onboard vendors on your own terms',
								'multivendorx'
							)}
						</h2>
						<p>
							{__(
								'Store name and email get a seller started. Install VuloForm to ask for tax IDs, store policies or ID verification upfront, so every new vendor arrives ready to sell.',
								'multivendorx'
							)}
						</p>
						<div className="mvx-locked-actions">
							<a
								className="mvx-locked-button"
								href={appLocalizer.vuloform.plugin_url}
							>
								{appLocalizer.vuloform.can_activate
									? __(
											'Activate VuloForm',
											'multivendorx'
										)
									: __('Install VuloForm', 'multivendorx')}
							</a>
							<a
								className="mvx-locked-link"
								href="https://wordpress.org/plugins/vuloform/"
								target="_blank"
								rel="noopener noreferrer"
							>
								{__('See what it adds', 'multivendorx')}
							</a>
						</div>
					</div>
				</div>
			</div>
		</CardComponent>
	</>
);

/** Settings → Registration: a preview of the VuloForm store registration form. */
const RegistrationFormPanel: React.FC = () => {
	const loadErrorMessage = __(
		'The form could not be loaded.',
		'multivendorx'
	);
	const { data: embed, error } = useVuloFormPreview(
		appLocalizer.apiUrl,
		appLocalizer.vuloform.form_id,
		appLocalizer.vuloform.installed,
		loadErrorMessage
	);

	if ( ! appLocalizer.vuloform.installed ) {
		return <DefaultRegistrationFields />;
	}

	return (
		<FormPreview
			adminUrl={appLocalizer.admin_url}
			installed={appLocalizer.vuloform.installed}
			pluginUrl={appLocalizer.vuloform.plugin_url}
			canActivate={appLocalizer.vuloform.can_activate}
			formId={appLocalizer.vuloform.form_id}
			embed={embed}
			error={error}
			companionTitle={__('Enable VuloForm', 'multivendorx')}
			companionDesc={__(
				'This form is built with VuloForm. Activate the plugin to show it and edit it here.',
				'multivendorx'
			)}
			activateLabel={__('Activate VuloForm', 'multivendorx')}
			installLabel={__('Install VuloForm', 'multivendorx')}
			editLabel={__('Edit form', 'multivendorx')}
			noticeText={sprintf(
				/* translators: %s: VuloForm link. */
				__(
					'This form is editable in %s. Use Edit form to change its fields and settings. Changes show here after you save the form and reload this page.',
					'multivendorx'
				),
				'<a href="https://wordpress.org/plugins/vuloform/" target="_blank" rel="noopener noreferrer"><strong>VuloForm</strong></a>'
			)}
		/>
	);
};

export default RegistrationFormPanel;
