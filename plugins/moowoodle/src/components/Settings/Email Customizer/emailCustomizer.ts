import { createElement } from 'react';
import { __ } from '@wordpress/i18n';
import EnrollmentEmailPanel from './EnrollmentEmailPanel';

export default {
	id: 'email-customizer',
	priority: 5,
	headerTitle: __('Email Customizer', 'moowoodle'),
	headerDescription: __(
		'Preview the enrollment email and edit it in VuloMail.',
		'moowoodle'
	),
	headerIcon: 'mail',
	hideSettingHeader: true,
	submitUrl: 'settings',
	modal: [],
	PanelComponent: () => createElement(EnrollmentEmailPanel),
};
