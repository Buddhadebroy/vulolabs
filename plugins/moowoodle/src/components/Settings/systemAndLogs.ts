import { __ } from '@wordpress/i18n';

/**
 * Settings → System & Logs, in two sub-tabs: Connection & Schedule, and Logs. SettingsNavigator draws it as a settings
 * folder, each sub-tab showing the sections it lists; both are one settings tab, saved together in
 * `moowoodle_system_logs_settings`.
 */
export default {
	id: 'system-logs',
	priority: 3,
	headerTitle: __('System & Logs', 'moowoodle'),
	headerDescription: __(
		'Connection timing, the synchronization schedule, and the error log.',
		'moowoodle'
	),
	headerIcon: 'tools',
	groupBySections: true,
	hideSettingHeader: true,
	submitUrl: 'settings',
	subTabs: [
		{
			id: 'connection-schedule',
			label: __('Connection & Schedule', 'moowoodle'),
			icon: 'tools',
			sections: ['system-logs-section-timing'],
		},
		{
			id: 'logs',
			label: __('Logs', 'moowoodle'),
			icon: 'info',
			sections: ['system-logs-section-logs'],
		},
	],
	modal: [
		{
			key: 'system-logs-section-timing',
			type: 'section',
			icon: 'tools',
			title: __('Connection & schedule', 'moowoodle'),
			desc: __(
				'How long to wait for Moodle, and how often the automatic synchronization runs.',
				'moowoodle'
			),
		},
		{
			key: 'moodle_timeout',
			type: 'text',
			settingDescription: __(
				'When WordPress sends a request to the Moodle server for data, communication delays might exceed the default server connection timeout. You can customize the timeout parameters by adjusting them here. <br>Default: 5 seconds.',
				'moowoodle'
			),
			size: 8,
			postInsideText: __('sec', 'moowoodle'),
			label: __('Connection timeout', 'moowoodle'),
			parameter: __('Seconds', 'moowoodle'),
		},
		{
			key: 'schedule_interval',
			type: 'text',
			settingDescription: __(
				'Select the interval for the user synchronization process. Based on this schedule, the cron job will run to sync users between WordPress and Moodle.',
				'moowoodle'
			),
			size: 8,
			postInsideText: __('min', 'moowoodle'),
			parameter: __('Minutes', 'moowoodle'),
			label: __('Automatic synchronization frequency', 'moowoodle'),
		},
		{
			key: 'system-logs-section-logs',
			type: 'section',
			icon: 'info',
			title: __('Logs', 'moowoodle'),
			desc: __(
				'Messages and errors MooWoodle has recorded. Filter them by severity or date, then copy or download them to share with support.',
				'moowoodle'
			),
		},
		{
			// `toggle: true`: the viewer also renders the Basic/Advanced control, stored under this key as
			// ['moowoodle_adv_log'] on, [] off.
			key: 'moowoodle_adv_log',
			type: 'log',
			classes: 'log-section full-width row',
			toggle: true,
			modeTitle: __('What to record', 'moowoodle'),
			modeDesc: __(
				'Basic records usual messages and errors. Advanced also records every request sent to Moodle™ and its response.',
				'moowoodle'
			),
			modeWarning: __(
				'Advanced recording is on, so the log grows quickly. Switch back to Basic when you are done troubleshooting.',
				'moowoodle'
			),
			modeLabels: {
				on: __('Advanced', 'moowoodle'),
				off: __('Basic', 'moowoodle'),
			},
			pluginLabel: __('MooWoodle', 'moowoodle'),
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
