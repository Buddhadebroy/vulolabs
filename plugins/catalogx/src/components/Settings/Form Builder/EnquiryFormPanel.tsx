/* global appLocalizer */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, FormGroupComponent, FormGroupWrapperComponent } from '@zyra/components';
import { TextInput } from '@zyra/inputs';
import { FormPreview, useVuloFormPreview } from 'zyra';
import { vuloFormPreviewLabels } from '../../../services/vuloFormPreviewLabels';
import '../../Popup/locked-preview.scss';

/**
 * Settings → Enquiry: when VuloForm isn't active, the enquiry form falls back to its two
 * built-in fields (name, email -- the only ones `modules/Enquiry/Rest.php`'s `create_item()`
 * recognizes by key) rather than installing VuloForm to show a preview. One single form card:
 * the real Name/Email fields, then the install/activate prompt below it. VuloForm is only needed
 * to add more fields (a message box, phone, file uploads, ...) to this form.
 */
const DefaultEnquiryFields: React.FC = () => (
	<CardComponent
		title={__('Enquiry form', 'catalogx')}
		titleIcon="form"
		desc={__(
			'Name and email are collected by default on every "Send an enquiry" form.',
			'catalogx'
		)}
	>
		<FormGroupWrapperComponent>
			<FormGroupComponent row label={__('Name', 'catalogx')}>
				<TextInput value="" disabled onChange={() => {}} />
			</FormGroupComponent>
			<FormGroupComponent row label={__('Email', 'catalogx')}>
				<TextInput value="" disabled onChange={() => {}} />
			</FormGroupComponent>
		</FormGroupWrapperComponent>

		<div
			style={{
				display: 'flex',
				justifyContent: 'center',
				padding: '1.5rem 0 0.5rem',
			}}
		>
			<div className="cx-locked-card">
				<span className="cx-locked-icon" aria-hidden="true">
					<i className="adminfont-form" />
				</span>
				<h2>
					{__('Turn browsers into buyers', 'catalogx')}
				</h2>
				<p>
					{__(
						'A quick name and email gets the enquiry in. Install VuloForm to ask shoppers what they actually need -- quantity, budget, a spec sheet upload -- before your sales team ever replies.',
						'catalogx'
					)}
				</p>
				<div className="cx-locked-actions">
					<a
						className="cx-locked-button"
						href={appLocalizer.vuloform_enquiry.plugin_url}
					>
						{appLocalizer.vuloform_enquiry.can_activate
							? __('Activate VuloForm', 'catalogx')
							: __('Install VuloForm', 'catalogx')}
					</a>
					<a
						className="cx-locked-link"
						href="https://wordpress.org/plugins/vuloform/"
						target="_blank"
						rel="noopener noreferrer"
					>
						{__('See what it adds', 'catalogx')}
					</a>
				</div>
			</div>
		</div>
	</CardComponent>
);

/** Settings → Enquiry: a preview of the VuloForm enquiry form. */
const EnquiryFormPanel: React.FC = () => {
	const loadErrorMessage = __('The form could not be loaded.', 'catalogx');
	const { data: embed, error } = useVuloFormPreview(
		appLocalizer.apiUrl,
		appLocalizer.vuloform_enquiry.form_id,
		appLocalizer.vuloform_enquiry.installed,
		loadErrorMessage
	);

	if (!appLocalizer.vuloform_enquiry.installed) {
		return <DefaultEnquiryFields />;
	}

	return (
		<FormPreview
			adminUrl={appLocalizer.url}
			installed={appLocalizer.vuloform_enquiry.installed}
			pluginUrl={appLocalizer.vuloform_enquiry.plugin_url}
			canActivate={appLocalizer.vuloform_enquiry.can_activate}
			formId={appLocalizer.vuloform_enquiry.form_id}
			embed={embed}
			error={error}
			{...vuloFormPreviewLabels()}
		/>
	);
};

export default EnquiryFormPanel;
