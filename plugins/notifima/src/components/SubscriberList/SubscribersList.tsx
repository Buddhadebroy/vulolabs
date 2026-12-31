/* global notifimaAppLocalizer */
import { getApiLink } from '@zyra/core';

import {
    BadgeComponent,
    ColumnComponent,
    ContainerComponent,
    EntityCellComponent,
    NavigatorHeaderComponent,
    statusLook,
} from '@zyra/components';
import PreviewTable from '../Popup/PreviewTable';
import { __, _n, sprintf } from '@wordpress/i18n';
import { csvHeaders, defaultCategoryCounts, subscriptions } from './SubscribersListUtil';
import axios from 'axios';
import { downloadCSV } from '../../services/csv';


/** The sample rows drawn behind a preview card: a few, as the preview fades out below them. */
const SAMPLE_ROWS = subscriptions.slice(0, 4);

const SubscribersList = () => {
    const headers = {
        product: {
            label: __('Product', 'woocommerce-product-stock-alert'),
            render: (row) => (
                <EntityCellComponent
                    tile={{ icon: 'single-product' }}
                    title={row.product}
                    badges={
                        <BadgeComponent
                            text={row.status}
                            {...statusLook(row.status_key)}
                        />
                    }
                    separator="dots"
                    details={[
                        row.sku,
                        row.email,
                        row.phone &&
                            sprintf(
                                /* translators: %s: phone number. */
                                __('Phone %s', 'woocommerce-product-stock-alert'),
                                row.phone
                            ),
                    ]
                        .filter(Boolean)
                        .map((text) => ({ text }))}
                />
            ),
        },
        date: {
            label: __('Date', 'woocommerce-product-stock-alert'),
            flex: '0 0 22%',
        },
    };

    const labels = {
        ofTotal: (total: number) =>
            sprintf(
                /* translators: %d: how many subscribers there are. */
                _n('of %d subscriber', 'of %d subscribers', total, 'woocommerce-product-stock-alert'),
                total
            ),
    };

    const downloadCSVByQuery = () => {
        // Call the API
        axios
            .get(getApiLink(notifimaAppLocalizer, 'subscribers'), {
                headers: { 'X-WP-Nonce': notifimaAppLocalizer.nonce },
            })
            .then((response) => {
                const rows = response.data || [];

                downloadCSV(
                    csvHeaders,
                    rows,
                    'subscriber.csv'
                );
            })
            .catch((error) => {
                console.error('CSV download failed:', error);
            });
    };

    const filters = [
        {
            key: 'created_at',
            label: __('Created', 'woocommerce-product-stock-alert'),
            type: 'date',
        },
    ];

    const defaultTableProps = {
        headers,
        categoryCounts: defaultCategoryCounts,
        labels,
        variant: 'framed',
        filters,
        search: {
            placeholder: __('Search subscribers…', 'woocommerce-product-stock-alert'),
            options: [
                {
                    label: __('Select', 'woocommerce-product-stock-alert'),
                    value: '',
                },
                {
                    label: __('Product Name', 'woocommerce-product-stock-alert'),
                    value: 'product_name',
                },
                {
                    label: __('Email', 'woocommerce-product-stock-alert'),
                    value: 'email',
                },
            ],
        },
        rows: subscriptions,
        totalRows: subscriptions.length,
    };

    const previewTable = (
        <PreviewTable
            defaultTableProps={defaultTableProps}
            filterHook="notifima_subscriber_list_table_props"
            sampleRows={SAMPLE_ROWS}
            proFeature={{
                title: __('Subscribers', 'woocommerce-product-stock-alert'),
                description: __(
                    'See every shopper waiting for a product, whether their back-in-stock email went out, and filter or export the list.',
                    'woocommerce-product-stock-alert'
                ),
                icon: 'subscriber',
            }}
            empty={{
                feature: {
                    title: __('Subscribers', 'woocommerce-product-stock-alert'),
                    description: __(
                        'Shoppers subscribe from the form on an out-of-stock product page. Each one shows here, with the product and whether they were notified.',
                        'woocommerce-product-stock-alert'
                    ),
                    icon: 'subscriber',
                },
                heading: __('No subscribers yet', 'woocommerce-product-stock-alert'),
                actions: (
                    <>
                        <a
                            className="zyra-locked-button"
                            href="#&tab=settings&subtab=subscription-form-designer"
                        >
                            {__('Design the form', 'woocommerce-product-stock-alert')}
                        </a>
                        <a
                            className="zyra-locked-link"
                            href="#&tab=settings&subtab=automation"
                        >
                            {__('Review automation', 'woocommerce-product-stock-alert')}
                        </a>
                    </>
                ),
                note: __(
                    'A preview with sample subscribers. Yours show here after the first signup.',
                    'woocommerce-product-stock-alert'
                ),
            }}
        />
    );

    return (
        <>
            <NavigatorHeaderComponent
                headerIcon="subscriber"
                headerDescription={__(
                    'Manage product subscription requests, track subscriber statuses, and monitor email notifications sent to interested customers.',
                    'woocommerce-product-stock-alert'
                )}
                headerTitle={__('Subscribers', 'woocommerce-product-stock-alert')}
                buttons={[
                    {
                        label: __('Download CSV', 'woocommerce-product-stock-alert'),
                        icon: 'download',
                        onClick: downloadCSVByQuery,
                    },
                ]}
            />
            <ContainerComponent general>
                <ColumnComponent>
                    {previewTable}
                </ColumnComponent>
            </ContainerComponent>
        </>
    );
};

export default SubscribersList;