/* global multivendorxAppLocalizer */
import React, { useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';

import { NavigatorHeaderComponent, statusLook } from '@zyra/components';
import { QueryProps, TableCard, TableRow } from '@zyra/table';

import {
	dashNavigate,
	formatDate,
	formatLocalDate,
	formatStatusLabel,
	truncateText,
} from '@/services/commonFunction';
import { useNavigate } from 'react-router-dom';

const Refund: React.FC = () => {
	const [rows, setRows] = useState<TableRow[][]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [totalRows, setTotalRows] = useState<number>(0);
	const [rowIds, setRowIds] = useState<number[]>([]);
	const navigate = useNavigate();
	const privacy =
		multivendorxAppLocalizer.admin_settings?.privacy?.[
			'customer_information_access'
		];
	const showCustomer = Boolean(privacy?.includes('name'));

	const labels = {
		ofTotal: (total: number) =>
			sprintf(
				/* translators: %d: how many refunds there are. */
				_n('of %d refund', 'of %d refunds', total, 'dc-woocommerce-multi-vendor'),
				total
			),
	};

	const headers = {
		order_title: {
			label: __('Order', 'dc-woocommerce-multi-vendor'),
			type: 'record',
			iconKey: 'info_icon',
			descriptionKey: 'info_descriptions',
			badgesKey: 'info_badges',
		},
		amount: {
			label: __('Refund amount', 'dc-woocommerce-multi-vendor'),
			type: 'currency',
			align: 'end',
			flex: '0 0 10rem',
			strong: true,
		},
		action: {
			type: 'action',
			label: __('Actions', 'dc-woocommerce-multi-vendor'),
			flex: '0 0 6.5rem',
			actions: [
				{
					label: __('View Order', 'dc-woocommerce-multi-vendor'),
					icon: 'eye',
					onClick: (row) =>
						dashNavigate(navigate, [
							'orders',
							'view',
							String(row.order_id),
						]),
				},
			],
		},
	};

	const infoRows = rows.map((row: any) => ({
		...row,
		order_title: `#${row.order_id}`,
		info_icon: 'undo',
		info_descriptions: [
			...(showCustomer
				? [{ value: row.customer_name }, { value: row.email }]
				: []),
			{ value: truncateText(row.customer_reason, 20) },
			{ value: formatDate(row.date_created) },
		],
		info_badges: [
			{
				text: formatStatusLabel(row.status),
				...statusLook(row.status),
			},
		],
	}));
	const filters = [
		{
			key: 'created_at',
			label: __('Created', 'dc-woocommerce-multi-vendor'),
			type: 'date',
		},
	];

	const doRefreshTableData = (query: QueryProps) => {
		setIsLoading(true);
		axios
			.get(getApiLink(multivendorxAppLocalizer, 'refunds'), {
				headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
				params: {
					page: query.paged || 1,
					row: query.per_page || 10,
					status: query.categoryFilter || '',
					search_action: query.searchAction || 'order_id',
					search_value: query.searchValue || '',
					store_id: multivendorxAppLocalizer.store_id,
					start_date: query.filter?.created_at?.startDate
						? formatLocalDate(query.filter.created_at.startDate)
						: '',
					end_date: query.filter?.created_at?.endDate
						? formatLocalDate(query.filter.created_at.endDate)
						: '',
					order_by: query.orderby,
					order: query.order,
				},
			})
			.then((response) => {
				const items = response.data || [];
				const ids = items
					.filter((item) => item?.review_id != null)
					.map((item) => item.review_id);

				setRowIds(ids);

				setRows(items);

				setTotalRows(Number(response.headers['x-wp-total']) || 0);
				setIsLoading(false);
			})
			.catch(() => {
				setRows([]);
				setTotalRows(0);
				setIsLoading(false);
			});
	};

	return (
		<>
			<NavigatorHeaderComponent
				headerTitle={__('Refund', 'dc-woocommerce-multi-vendor')}
				headerDescription={__(
					'Manage and process refund requests from customers.',
					'dc-woocommerce-multi-vendor'
				)}
			/>
			<TableCard
				headers={headers}
				labels={labels}
				variant="framed"
				rows={infoRows}
				totalRows={totalRows}
				isLoading={isLoading}
				onQueryUpdate={doRefreshTableData}
				ids={rowIds}
				search={{
					placeholder: __('Search refunds…', 'dc-woocommerce-multi-vendor'),
					size: 8,
					options: [
						{
							label: __('Order Id', 'dc-woocommerce-multi-vendor'),
							value: 'order_id',
						},
						{
							label: __('Customer', 'dc-woocommerce-multi-vendor'),
							value: 'customer',
						},
					],
				}}
				filters={filters}
				format={multivendorxAppLocalizer.date_format}
				currency={{
					currencySymbol: multivendorxAppLocalizer.currency_symbol,
					priceDecimals: multivendorxAppLocalizer.price_decimals,
					decimalSeparator: multivendorxAppLocalizer.decimal_separator,
					thousandSeparator: multivendorxAppLocalizer.thousand_separator,
					currencyPosition: multivendorxAppLocalizer.currency_position,
				}}
				emptyState={{
					icon: 'marketplace-refund',
					title: __('No refund requests yet', 'dc-woocommerce-multi-vendor'),
				}}
			/>
		</>
	);
};

export default Refund;
