/* global appLocalizer */
import React from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { CardComponent, FormGroupComponent, FormGroupWrapperComponent } from '@zyra/components';
import { TextInput } from '@zyra/inputs';
import { FormPreview, useVuloFormPreview } from 'zyra';
import '../Popup/locked-preview.scss';

/**
 * Settings → Subscription Form Designer: when VuloForm isn't active, the back-in-stock form
 * falls back to its one built-in field (email -- the only one `Templates::back_in_stock_template()`
 * requires) rather than installing VuloForm to show a preview. One single form card: the real
 * Email field, then the install/activate prompt below it. VuloForm is only needed to add more
 * fields (e.g. a phone number for SMS alerts) or change the wording.
 */
const DefaultSubscriptionField: React.FC = () => (
	<CardComponent
		title={__('Subscription form', 'notifima')}
		titleIcon="bell"
		desc={__(
			'Collects an email address to notify a visitor when this product is back in stock.',
			'notifima'
		)}
	>
		<FormGroupWrapperComponent>
			<FormGroupComponent row label={__('Email', 'notifima')}>
				<TextInput value="" disabled onChange={() => {}} />
			</FormGroupComponent>
		</FormGroupWrapperComponent>

		<div className="nf-locked" style={{ minHeight: '20rem' }}>
			<div
				className="nf-locked-preview"
				style={{ maxHeight: '20rem' }}
				aria-hidden="true"
				{...({ inert: '' } as Record<string, unknown>)}
			>
				<FormGroupWrapperComponent>
					<FormGroupComponent
						row
						label={__('Phone (for SMS alerts)', 'notifima')}
					>
						<TextInput value="" disabled onChange={() => {}} />
					</FormGroupComponent>
					<FormGroupComponent
						row
						label={__('Message to shopper', 'notifima')}
					>
						<TextInput value="" disabled onChange={() => {}} />
					</FormGroupComponent>
					<FormGroupComponent
						row
						label={__('Marketing consent', 'notifima')}
					>
						<TextInput value="" disabled onChange={() => {}} />
					</FormGroupComponent>
				</FormGroupWrapperComponent>
			</div>

			<div className="nf-locked-overlay">
				<div className="nf-locked-card">
					<span className="nf-locked-icon" aria-hidden="true">
						<i className="adminfont-form" />
					</span>
					<h2>{__('Catch every restock sale', 'notifima')}</h2>
					<p>
						{__(
							'An email gets the alert out. Install VuloForm for free to also collect a phone number for SMS, customize the wording, and edit this form yourself -- no code needed.',
							'notifima'
						)}
					</p>
					<div className="nf-locked-actions">
						<a
							className="nf-locked-button"
							href={appLocalizer.vuloform.plugin_url}
						>
							{appLocalizer.vuloform.can_activate
								? __('Activate VuloForm', 'notifima')
								: __('Install VuloForm for free', 'notifima')}
						</a>
						<a
							className="nf-locked-link"
							href="https://wordpress.org/plugins/vuloform/"
							target="_blank"
							rel="noopener noreferrer"
						>
							{__('See what it adds', 'notifima')}
						</a>
					</div>
				</div>
			</div>
		</div>
	</CardComponent>
);

/** Settings → Subscription Form Designer: a preview of the VuloForm subscription form. */
const VuloFormPanel: React.FC = () => {
	const loadErrorMessage = __(
		'The subscription form could not be loaded.',
		'notifima'
	);
	const { data: embed, error } = useVuloFormPreview(
		appLocalizer.apiUrl,
		appLocalizer.vuloform.form_id,
		appLocalizer.vuloform.installed,
		loadErrorMessage
	);

	if (!appLocalizer.vuloform.installed) {
		return <DefaultSubscriptionField />;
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
			companionTitle={__('Enable VuloForm', 'notifima')}
			companionDesc={__(
				'The back in stock subscription form is built with VuloForm. Activate the plugin to show the form on your products and edit it here.',
				'notifima'
			)}
			activateLabel={__('Activate VuloForm', 'notifima')}
			installLabel={__('Install VuloForm for free', 'notifima')}
			editLabel={__('Edit form', 'notifima')}
			noticeText={sprintf(
				/* translators: %s: VuloForm link. */
				__(
					'This form is editable in %s. Use Edit form to change its fields and settings. Changes show here after you save the form and reload this page.',
					'notifima'
				),
				'<a href="https://wordpress.org/plugins/vuloform/" target="_blank" rel="noopener noreferrer"><strong>VuloForm</strong></a>'
			)}
		/>
	);
};

export default VuloFormPanel;
