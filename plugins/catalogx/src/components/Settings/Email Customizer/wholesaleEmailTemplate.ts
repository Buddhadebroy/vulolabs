import { createElement } from 'react';
import { __ } from '@wordpress/i18n';
import WholesaleEmailPanel from './WholesaleEmailPanel';

export default {
    id: 'wholesale-email-template',
    priority: 3,
    headerTitle: __('Wholesale', 'woocommerce-catalog-enquiry'),
    headerDescription: __(
        'Preview the wholesale registration email and edit it in VuloMail.',
        'catalogx'
    ),
    headerIcon: 'wholesale',
    hideSettingHeader: true,
    submitUrl: 'settings',
    modal: [],
    PanelComponent: () => createElement(WholesaleEmailPanel),
};