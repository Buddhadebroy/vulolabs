import { __ } from '@wordpress/i18n';

/**
 * Settings → Logs: log viewer plus the Basic/Advanced recording level (`toggle: true`, stored under the field's key as
 * ['notifima_adv_log'] on, [] off).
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
				'Messages and errors Notifima has recorded. Filter them by severity or date, then copy or download them to share with support.',
				'notifima'
			),
		},
		{
			key: 'notifima_adv_log',
			type: 'log',
			classes: 'log-section full-width row',
			toggle: true,
			modeTitle: __('What to record', 'notifima'),
			modeDesc: __(
				'Basic records usual messages and errors. Advanced also records every notification send attempt (recipient, product, result).',
				'notifima'
			),
			modeWarning: __(
				'Advanced recording is on, so the log grows quickly. Switch back to Basic when you are done troubleshooting.',
				'notifima'
			),
			modeLabels: {
				on: __('Advanced', 'notifima'),
				off: __('Basic', 'notifima'),
			},
			pluginLabel: __('Notifima', 'notifima'),
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
