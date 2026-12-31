/* global notifimaAppLocalizer */
import { MultiCheckboxInput } from '@zyra/inputs';
import {
    BadgeComponent,
    ColumnComponent,
    ContainerComponent,
    EntityCellComponent,
    NavigatorHeaderComponent,
    statusLook,
} from '@zyra/components';
import { formatPrice } from '../../services/money';
import PreviewTable from '../Popup/PreviewTable';
import { __, _n, sprintf } from '@wordpress/i18n';
import { defaultCategoryCounts, dummyProducts } from './ManagestockUtil';


/** No-op handler for the sample rows' controls: LockedPreview makes the sample inert. */
const noop = () => undefined;

/** The sample rows drawn behind a preview card: a few, as the preview fades out below them. */
const SAMPLE_ROWS = dummyProducts.slice(0, 4);

const Managestock = () => {
    const backorderText: Record<string, string> = {
        no: __('Backorders off', 'woocommerce-product-stock-alert'),
        notify: __('Backorders on, tell the shopper', 'woocommerce-product-stock-alert'),
        yes: __('Backorders on', 'woocommerce-product-stock-alert'),
    };

    // Same four columns as Notifima Pro's table (Headers.tsx), so the preview matches what Pro unlocks.
    const headers = {
        product: {
            label: __('Product', 'woocommerce-product-stock-alert'),
            render: (row) => (
                <EntityCellComponent
                    tile={{ icon: 'single-product' }}
                    title={row.name}
                    badges={<BadgeComponent color="gray" text={row.type} />}
                    details={row.sku ? [{ text: row.sku }] : []}
                />
            ),
        },
        price: {
            label: __('Price', 'woocommerce-product-stock-alert'),
            flex: '0 0 17%',
            strong: true,
            render: (row) =>
                row.sale_price ? (
                    <>
                        {formatPrice(row.sale_price)}{' '}
                        <del>{formatPrice(row.regular_price)}</del>
                    </>
                ) : (
                    formatPrice(row.regular_price)
                ),
        },
        stock: {
            label: __('Stock', 'woocommerce-product-stock-alert'),
            flex: '0 0 22%',
            render: (row) => (
                <EntityCellComponent
                    plain
                    control={
                        <MultiCheckboxInput
                            look="toggle"
                            modules={[]}
                            options={[
                                {
                                    key: `enabled-${row.id}`,
                                    value: 'enabled',
                                },
                            ]}
                            value={row.manage_stock ? ['enabled'] : []}
                            onChange={noop}
                        />
                    }
                    title={
                        row.manage_stock
                            ? sprintf(
                                    /* translators: %s: how many are in stock. */
                                    __('%s left', 'woocommerce-product-stock-alert'),
                                    row.stock_quantity ?? 0
                                )
                            : __('Not tracked', 'woocommerce-product-stock-alert')
                    }
                    details={[
                        {
                            text: row.manage_stock
                                ? backorderText[row.backorders]
                                : __('Turn on to count stock', 'woocommerce-product-stock-alert'),
                        },
                    ]}
                />
            ),
        },
        status: {
            label: __('Availability', 'woocommerce-product-stock-alert'),
            flex: '0 0 18%',
            render: (row) => (
                <EntityCellComponent
                    title={row.status}
                    titleColor={statusLook(row.status_class).color}
                />
            ),
        },
    };

    const labels = {
        ofTotal: (total: number) =>
            sprintf(
                /* translators: %d: how many products there are. */
                _n('of %d product', 'of %d products', total, 'woocommerce-product-stock-alert'),
                total
            ),
    };

    const buttonActions = [
        {
            label: __('Download CSV', 'woocommerce-product-stock-alert'),
            icon: 'download',
            color: 'secondary',
            onClickWithQuery: noop,
        },
    ];

    const filters = [
        {
            key: 'product_type',
            label: __('Product type', 'woocommerce-product-stock-alert'),
            type: 'select',
            options: [
                {
                    label: __('Simple', 'woocommerce-product-stock-alert'),
                    value: 'simple',
                },
                {
                    label: __('Variable', 'woocommerce-product-stock-alert'),
                    value: 'variable',
                },
            ],
        },
    ];

    const defaultTableProps = {
        headers,
        labels,
        variant: 'framed',
        buttonActions,
        categoryCounts: defaultCategoryCounts,
        filters,
        expandable: true,
        expandText: __('View variations', 'woocommerce-product-stock-alert'),
        expandedText: __('Viewing', 'woocommerce-product-stock-alert'),
        search: {
            placeholder: __('Search products…', 'woocommerce-product-stock-alert'),
            options: [
                {
                    label: __('Select', 'woocommerce-product-stock-alert'),
                    value: '',
                },
                {
                    label: __('Product Name', 'woocommerce-product-stock-alert'),
                    value: 'name',
                },
                {
                    label: __('SKU', 'woocommerce-product-stock-alert'),
                    value: 'sku',
                },
            ],
        },
        rows: dummyProducts,
        totalRows: dummyProducts.length,
    };

    const previewTable = (
        <PreviewTable
            defaultTableProps={defaultTableProps}
            filterHook="notifima_manage_stock_table_props"
            sampleRows={SAMPLE_ROWS}
            proFeature={{
                title: __('Manage Stock', 'woocommerce-product-stock-alert'),
                description: __(
                    'Edit stock, prices and backorders for every product and variation in one table, and import or export it as a CSV.',
                    'woocommerce-product-stock-alert'
                ),
                icon: 'store-analytics',
            }}
            empty={{
                feature: {
                    title: __('Manage Stock', 'woocommerce-product-stock-alert'),
                    description: __(
                        'Every WooCommerce product and variation shows here, with its stock, prices and how many shoppers are waiting for it.',
                        'woocommerce-product-stock-alert'
                    ),
                    icon: 'store-analytics',
                },
                heading: __('No products yet', 'woocommerce-product-stock-alert'),
                actions: (
                    <a
                        className="zyra-locked-button"
                        href={`${notifimaAppLocalizer.admin_url}post-new.php?post_type=product`}
                    >
                        {__('Add a product', 'woocommerce-product-stock-alert')}
                    </a>
                ),
                note: __(
                    'A preview with sample products. Yours show here once you add them.',
                    'woocommerce-product-stock-alert'
                ),
            }}
        />
    );

    return (
        <>
            <NavigatorHeaderComponent
                headerIcon="store-analytics"
                headerDescription={__(
                    'Manage product inventory, monitor stock availability, and update stock settings for simple and variable products.',
                    'woocommerce-product-stock-alert'
                )}
                headerTitle={__('Manage Stock', 'woocommerce-product-stock-alert')}
            />
            <ContainerComponent general>
                <ColumnComponent>
                    {previewTable}
                </ColumnComponent>
            </ContainerComponent>
        </>
    );
};

export default Managestock;