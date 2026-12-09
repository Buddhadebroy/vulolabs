import { __ } from '@wordpress/i18n';

export default {
	id: 'log',
	priority: 2,
	headerTitle: __('Log', 'multivendorx'),
	headerDescription: __(
		'Site errors and events are logged for easy troubleshooting.',
		'multivendorx'
	),
	headerIcon: 'document',
	submitUrl: 'settings',
	modal: [
		{
			key: 'multivendorx_adv_log',
			type: 'log',
			classes: 'log-section full-width',
			toggle: true,
			modeTitle: __('What to record', 'multivendorx'),
			modeDesc: __(
				'Basic records usual messages and errors. Advanced also records every marketplace sync and vendor action in detail.',
				'multivendorx'
			),
			modeWarning: __(
				'Advanced recording is on, so the log grows quickly. Switch back to Basic when you are done troubleshooting.',
				'multivendorx'
			),
			modeLabels: {
				on: __('Advanced', 'multivendorx'),
				off: __('Basic', 'multivendorx'),
			},
			pluginLabel: __('MultiVendorX', 'multivendorx'),
			apiLink: 'logs',
			fileName: 'error.txt',
		},
	],
};
