import { __ } from '@wordpress/i18n';

/** `id`/`priority`/`headerTitle`/`headerIcon` are read by NavigatorComponent to list the tab and route to it. */
export default {
	id: 'logs',
	priority: 10,
	headerTitle: __('Logs', 'vulopilot'),
	headerDescription: __(
		'Recent errors recorded while Developer Tools → debug logging is enabled.',
		'vulopilot'
	),
	groupBySections: true,
	hideSettingHeader: true,
	headerIcon: 'info',
	submitUrl: 'settings',
	modal: [
		{
			key: 'vulopilot_log_viewer',
			type: 'log',
			classes: 'log-section full-width row',
			pluginLabel: __('VuloPilot', 'vulopilot'),
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
