/* global multivendorxAppLocalizer */
import React from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { ColumnComponent, ContainerComponent, EntityCellComponent } from '@zyra/components';
import { TableCard } from '@zyra/table';
import { formatCurrency, formatDate } from '../../services/commonFunction';
import LockedPreview from '../Popup/LockedPreview';
import { SAMPLE_DIRECT_TRANSACTIONS } from '../Popup/sampleRows';

/**
 * Transaction history → Direct transactions while MultiVendorX Pro isn't active: the table Pro shows
 * (multivendorx-pro/src/components/Transaction/direct-transaction.tsx, same columns), with sample rows behind the
 * "comes with MultiVendorX Pro" card.
 */
const DirectTransactionPreview: React.FC = () => {
	const labels = {
		ofTotal: (total: number) =>
			sprintf(
				/* translators: %d: how many transactions there are. */
				_n('of %d transaction', 'of %d transactions', total, 'dc-woocommerce-multi-vendor'),
				total
			),
	};

	const headers = {
		narration: {
			label: __('Transaction', 'dc-woocommerce-multi-vendor'),
			type: 'record',
			iconKey: 'info_icon',
			descriptionKey: 'info_descriptions',
		},
		order_id: {
			label: __('Order', 'dc-woocommerce-multi-vendor'),
			flex: '0 0 26%',
			render: (row) => (
				<EntityCellComponent
					plain
					title={`#${row.order_id}`}
					separator="dots"
					details={[
						{
							text: sprintf(
								/* translators: %s: the commission's number. */
								__('Commission #%s', 'dc-woocommerce-multi-vendor'),
								row.commission_id
							),
						},
					]}
				/>
			),
		},
		store_gross: {
			label: __('Store amount', 'dc-woocommerce-multi-vendor'),
			align: 'end',
			flex: '0 0 12rem',
			render: (row) => (
				<EntityCellComponent
					title={formatCurrency(row.store_gross)}
					separator="dots"
					details={[
						{
							text: Number(row.store_gateway_fee)
								? `${__('Gateway fee', 'dc-woocommerce-multi-vendor')} ${formatCurrency(row.store_gateway_fee)}`
								: __('No gateway fee', 'dc-woocommerce-multi-vendor'),
						},
					]}
				/>
			),
		},
	};

	return (
		<ContainerComponent>
			<ColumnComponent>
				<LockedPreview
					feature={{
						title: __('Direct transactions', 'dc-woocommerce-multi-vendor'),
						description: __(
							'Track every payment that goes straight to a store through Stripe Connect or PayPal Marketplace, with its order, commission and gateway fee.',
							'dc-woocommerce-multi-vendor'
						),
						icon: 'store-reactivated',
					}}
				>
					<TableCard
						headers={headers}
						labels={labels}
						variant="framed"
						rows={SAMPLE_DIRECT_TRANSACTIONS.map((row) => ({
							...row,
							info_icon: 'wallet',
							info_descriptions: [
								{ value: `#${row.id}` },
								{ value: formatDate(row.created_at) },
							],
						}))}
						totalRows={SAMPLE_DIRECT_TRANSACTIONS.length}
						search={{ placeholder: __('Search transactions…', 'dc-woocommerce-multi-vendor') }}
						format={multivendorxAppLocalizer.date_format}
						currency={{
							currencySymbol: multivendorxAppLocalizer.currency_symbol,
							priceDecimals: multivendorxAppLocalizer.price_decimals,
							decimalSeparator: multivendorxAppLocalizer.decimal_separator,
							thousandSeparator: multivendorxAppLocalizer.thousand_separator,
							currencyPosition: multivendorxAppLocalizer.currency_position,
						}}
					/>
				</LockedPreview>
			</ColumnComponent>
		</ContainerComponent>
	);
};

export default DirectTransactionPreview;
