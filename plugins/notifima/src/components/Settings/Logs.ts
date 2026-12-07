import { __ } from '@wordpress/i18n';

/**
 * Settings → Logs: read-only viewer for Notifima's error log.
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
			key: 'notifima_log_viewer',
			type: 'log',
			classes: 'log-section full-width row',
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
