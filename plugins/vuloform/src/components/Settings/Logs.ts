import { __ } from '@wordpress/i18n';

/**
 * Settings → Logs: read-only viewer for VuloForm's error log (module failures, etc).
 */
export default {
	id: 'logs',
	priority: 4,
	headerTitle: __('Logs', 'vuloform'),
	headerDescription: __(
		'Recent errors, such as an extension module that failed to start.',
		'vuloform'
	),
	groupBySections: true,
	hideSettingHeader: true,
	headerIcon: 'info',
	submitUrl: 'settings',
	modal: [
		{
			key: 'vuloform_log_viewer',
			type: 'log',
			classes: 'log-section full-width row',
			pluginLabel: __('VuloForm', 'vuloform'),
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
