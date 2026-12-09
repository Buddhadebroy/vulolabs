import { __ } from '@wordpress/i18n';

/**
 * `id`/`priority`/`headerTitle`/`headerIcon` are read by NavigatorComponent to list the tab and route to it.
 * The log field's own `toggle: true` reuses `enable_debug_logging` (Utill::VULOPILOT_SETTINGS_DEFAULTS), the same
 * checkbox-array flag `Utill::log()` already reads to gate every `util->log()` call.
 */
export default {
	id: 'logs',
	priority: 10,
	headerTitle: __('Logs', 'vulopilot'),
	headerDescription: __('Recent errors recorded by VuloPilot.', 'vulopilot'),
	groupBySections: true,
	hideSettingHeader: true,
	headerIcon: 'info',
	submitUrl: 'settings',
	modal: [
		{
			key: 'enable_debug_logging',
			type: 'log',
			classes: 'log-section full-width row',
			toggle: true,
			modeTitle: __('What to record', 'vulopilot'),
			modeDesc: __(
				'Basic records usual messages and errors. Advanced also records detailed debug output for every module.',
				'vulopilot'
			),
			modeWarning: __(
				'Advanced recording is on, so the log grows quickly. Switch back to Basic when you are done troubleshooting.',
				'vulopilot'
			),
			modeLabels: {
				on: __('Advanced', 'vulopilot'),
				off: __('Basic', 'vulopilot'),
			},
			pluginLabel: __('VuloPilot', 'vulopilot'),
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
