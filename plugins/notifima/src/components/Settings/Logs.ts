import { createElement, Fragment } from 'react';
import { __ } from '@wordpress/i18n';
import './log-mode-field.scss';

/**
 * The Logs card's toggle text: both words are rendered, and log-mode-field.scss shows "Basic" while the toggle is
 * off and "Advanced" while it is on.
 */
const logModeLabel = createElement(
	Fragment,
	null,
	createElement(
		'span',
		{ className: 'ntf-log-mode-off' },
		__('Basic', 'notifima')
	),
	createElement(
		'span',
		{ className: 'ntf-log-mode-on' },
		__('Advanced', 'notifima')
	)
);

/**
 * Settings → Logs: error log viewer, plus a Basic/Advanced verbosity toggle.
 */
export default {
	id: 'logs',
	priority: 5,
	headerTitle: __('Logs', 'notifima'),
	headerDescription: __('Recent errors recorded by Notifima.', 'notifima'),
	groupBySections: true,
	hideSettingHeader: true,
	headerIcon: 'info',
	submitUrl: 'settings',
	modal: [
		{
			key: 'logs-section',
			type: 'section',
			icon: 'info',
			title: __('Logs', 'notifima'),
			desc: __(
				'Basic records Notifima’s usual messages and errors. Advanced also records every notification send attempt (recipient, product, result), so the log grows quickly: turn it on only while troubleshooting.',
				'notifima'
			),
		},
		{
			// Same key and stored value convention as moowoodle: ['notifima_adv_log'] on, [] off.
			key: 'notifima_adv_log',
			type: 'checkbox',
			look: 'toggle',
			classes: 'ntf-log-mode-row',
			options: [
				{
					key: 'notifima_adv_log',
					value: 'notifima_adv_log',
					label: logModeLabel,
				},
			],
		},
		{
			key: 'notifima_log_viewer',
			type: 'log',
			classes: 'log-section full-width row',
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
