/* global appLocalizer */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, FormGroupComponent, FormGroupWrapperComponent } from '@zyra/components';
import { TextInput } from '@zyra/inputs';
import { FormPreview, useVuloFormPreview } from 'zyra';
import { vuloFormPreviewLabels } from '../../../services/vuloFormPreviewLabels';
import '../../Popup/locked-preview.scss';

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

		<div className="cx-locked" style={{ minHeight: '20rem' }}>
			<div
				className="cx-locked-preview"
				style={{ maxHeight: '20rem' }}
				aria-hidden="true"
				{...({ inert: '' } as Record<string, unknown>)}
			>
				<FormGroupWrapperComponent>
					<FormGroupComponent row label={__('Quantity', 'catalogx')}>
						<TextInput value="" disabled onChange={() => {}} />
					</FormGroupComponent>
					<FormGroupComponent row label={__('Budget', 'catalogx')}>
						<TextInput value="" disabled onChange={() => {}} />
					</FormGroupComponent>
					<FormGroupComponent
						row
						label={__('Spec sheet upload', 'catalogx')}
					>
						<TextInput value="" disabled onChange={() => {}} />
					</FormGroupComponent>
				</FormGroupWrapperComponent>
			</div>

			<div className="cx-locked-overlay">
				<div className="cx-locked-card">
					<span className="cx-locked-icon" aria-hidden="true">
						<i className="adminfont-form" />
					</span>
					<h2>
						{__('Turn browsers into buyers', 'catalogx')}
					</h2>
					<p>
						{__(
							'A quick name and email gets the enquiry in. Install VuloForm for free to ask shoppers what they actually need -- quantity, budget, a spec sheet upload -- and customize or edit this form yourself, no code needed.',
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
								: __('Install VuloForm for free', 'catalogx')}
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
		</div>
	</CardComponent>
);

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
