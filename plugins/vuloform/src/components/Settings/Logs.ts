import { __ } from '@wordpress/i18n';

/**
 * Settings → Logs: log viewer plus the Basic/Advanced recording level (`toggle: true`, stored under the field's key as
 * ['vuloform_adv_log'] on, [] off — see Utill::SETTINGS_DEFAULTS).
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
			key: 'vuloform_adv_log',
			type: 'log',
			classes: 'log-section full-width row',
			toggle: true,
			modeTitle: __('What to record', 'vuloform'),
			modeDesc: __(
				'Basic records usual messages and errors. Advanced also records every submission and module step in detail.',
				'vuloform'
			),
			modeWarning: __(
				'Advanced recording is on, so the log grows quickly. Switch back to Basic when you are done troubleshooting.',
				'vuloform'
			),
			modeLabels: {
				on: __('Advanced', 'vuloform'),
				off: __('Basic', 'vuloform'),
			},
			pluginLabel: __('VuloForm', 'vuloform'),
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
