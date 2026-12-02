/* global appLocalizer */
import React, { useRef, useState } from 'react';
import { __ } from '@wordpress/i18n';
import { EmailPreview, useVuloMailTemplatePreview } from 'zyra';
import '../../Popup/locked-preview.scss';

/**
 * Sample values so the admin preview reads like a real enquiry instead of showing raw `{tag}`
 * placeholders. Preview-only -- sending always substitutes the real submitted values (see
 * `CatalogX\VuloMail\Integration::send()`).
 */
const demoTags = {
	'{product_name}': __('Sample Product', 'catalogx'),
	'{user_name}': __('Jane Doe', 'catalogx'),
	'{user_email}': 'jane.doe@example.com',
	'{enquiry_details}': __(
		'Is this product available in other colors?',
		'catalogx'
	),
	'{date_time}': new Date().toLocaleString(),
};

const substituteDemoTags = (text: string): string =>
	Object.entries(demoTags).reduce(
		(withTags, [tag, value]) => withTags.split(tag).join(value),
		text
	);

/**
 * Settings → Email Customizer → Enquiry: a preview of the VuloMail-managed enquiry email.
 *
 * While VuloMail isn't active, this plugin's own default template (the same fallback
 * `Integration::send()` uses) is rendered directly -- dimmed, with the install/activate prompt
 * floating over it -- rather than a blank guard card, same `cx-locked*` pattern
 * `EnquiryFormPanel.tsx` uses.
 */
const EnquiryEmailPanel: React.FC = () => {
	const loadErrorMessage = __('The email could not be loaded.', 'catalogx');
	const { data, error } = useVuloMailTemplatePreview(
		appLocalizer.apiUrl,
		appLocalizer.nonce,
		appLocalizer.vulomail_enquiry.template_name,
		appLocalizer.vulomail_enquiry.installed &&
			appLocalizer.vulomail_enquiry.available,
		demoTags,
		loadErrorMessage
	);

	const [previewHeight, setPreviewHeight] = useState(240);
	const previewFrame = useRef<HTMLIFrameElement>(null);

	const fitPreviewHeight = () => {
		const doc = previewFrame.current?.contentDocument;

		if (doc?.body) {
			setPreviewHeight(doc.documentElement.scrollHeight + 8);
		}
	};

	if (!appLocalizer.vulomail_enquiry.installed) {
		const previewHtml = substituteDemoTags(
			appLocalizer.vulomail_enquiry.content
		);
		const previewDocument = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;padding:0;background:transparent;font-family:${
			window.getComputedStyle(window.document.body).fontFamily ||
			'sans-serif'
		}}body{padding:1rem}</style></head><body>${previewHtml}</body></html>`;

		return (
			<div className="cx-locked" style={{ minHeight: '20rem' }}>
				<div
					className="cx-locked-preview"
					style={{ maxHeight: '20rem' }}
					aria-hidden="true"
					{...({ inert: '' } as Record<string, unknown>)}
				>
					<iframe
						ref={previewFrame}
						title={__('Email preview', 'catalogx')}
						sandbox="allow-same-origin"
						srcDoc={previewDocument}
						onLoad={fitPreviewHeight}
						style={{
							width: '100%',
							height: previewHeight,
							border: 0,
							display: 'block',
							pointerEvents: 'none',
							margin: '0 auto',
						}}
					/>
				</div>

				<div className="cx-locked-overlay">
					<div className="cx-locked-card">
						<span className="cx-locked-icon" aria-hidden="true">
							<i className="adminfont-form" />
						</span>
						<h2>
							{__('Enable VuloMail', 'catalogx')}
						</h2>
						<p>
							{__(
								'This email is built with VuloMail. Activate the plugin to show it and edit it here.',
								'catalogx'
							)}
						</p>
						<div className="cx-locked-actions">
							<a
								className="cx-locked-button"
								href={appLocalizer.vulomail_enquiry.plugin_url}
							>
								{__('Install VuloMail for free', 'catalogx')}
							</a>
							<a
								className="cx-locked-link"
								href="https://wordpress.org/plugins/vulomail/"
								target="_blank"
								rel="noopener noreferrer"
							>
								{__('Learn more', 'catalogx')}
							</a>
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<EmailPreview
			installed={appLocalizer.vulomail_enquiry.installed}
			pluginUrl={appLocalizer.vulomail_enquiry.plugin_url}
			available={appLocalizer.vulomail_enquiry.available}
			editUrl={appLocalizer.vulomail_enquiry.edit_url}
			subject={data?.subject}
			content={data?.content}
			error={error}
			companionTitle={__('Enable VuloMail', 'catalogx')}
			companionDesc={__(
				'This email is built with VuloMail. Activate the plugin to show it and edit it here.',
				'catalogx'
			)}
			activateLabel={__('Activate VuloMail', 'catalogx')}
			installLabel={__('Install VuloMail for free', 'catalogx')}
			editLabel={__('Edit in VuloMail', 'catalogx')}
			noticeText={__(
				'This email is editable in VuloMail. Use Edit in VuloMail to change its subject, text and layout. Changes show here after you save it there and reload this page.',
				'catalogx'
			)}
			subjectLabel={__('Subject:', 'catalogx')}
		/>
	);
};

export default EnquiryEmailPanel;
