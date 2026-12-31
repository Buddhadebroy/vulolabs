/* global multivendorxAppLocalizer */
import React, { useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';
import { ContainerComponent, ColumnComponent, ButtonInput, statusLook } from '@zyra/components';
import { TableCard, TableRow, QueryProps, CategoryCount } from '@zyra/table';
import {
	formatDate,
	formatLocalDate,
	formatStatusLabel,
	getUrl,
} from '../../services/commonFunction';
import ListGate from '../Popup/ListGate';
import useNoRecordsYet from '../Popup/useNoRecordsYet';
import { SAMPLE_STORES, sampleCategoryCounts } from '../Popup/sampleRows';

interface StoreTableProps {
	/** Opens the "Add Store" popup (Stores' header button); the "No stores yet" card offers it too. */
	onAddStore?: () => void;
}

const StoreTable: React.FC<StoreTableProps> = ({ onAddStore }) => {
	const [isLoading, setIsLoading] = useState(false);
	const [rowIds, setRowIds] = useState<number[]>([]);
	const [rows, setRows] = useState<TableRow[][]>([]);
	const [totalRows, setTotalRows] = useState<number>(0);
	const [categoryCounts, setCategoryCounts] = useState<
		CategoryCount[] | null
	>(null);

	const doRefreshTableData = (query: QueryProps) => {
		setIsLoading(true);
		axios
			.get(getApiLink(multivendorxAppLocalizer, 'stores'), {
				headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
				params: {
					page: query.paged || 1,
					row: query.per_page || 10,
					filter_status:
						query.categoryFilter === 'all'
							? ''
							: query.categoryFilter,
					search_value: query.searchValue || '',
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
					.filter((item) => item?.id != null)
					.map((item) => item.id);

				setRowIds(ids);

				setRows(items);

				setCategoryCounts([
					{
						value: 'all',
						label: __('All', 'dc-woocommerce-multi-vendor'),
						count: Number(response.headers['x-wp-total']) || 0,
					},
					{
						value: 'active',
						label: __('Active', 'dc-woocommerce-multi-vendor'),
						count:
							Number(response.headers['x-wp-status-active']) || 0,
					},
					{
						value: 'under_review',
						label: __('Under Review', 'dc-woocommerce-multi-vendor'),
						count:
							Number(
								response.headers['x-wp-status-under-review']
							) || 0,
					},
					{
						value: 'suspended',
						label: __('Suspended', 'dc-woocommerce-multi-vendor'),
						count:
							Number(response.headers['x-wp-status-suspended']) ||
							0,
					},
					{
						value: 'deactivated',
						label: __('Deactivated', 'dc-woocommerce-multi-vendor'),
						count:
							Number(
								response.headers['x-wp-status-deactivated']
							) || 0,
					},
				]);

				setTotalRows(Number(response.headers['x-wp-total']) || 0);
				setIsLoading(false);
			})
			.catch((error) => {
				setRows([]);
				setTotalRows(0);
				setIsLoading(false);
				console.error(error);
			});
	};

	const labels = {
		ofTotal: (total: number) =>
			sprintf(
				/* translators: %d: how many stores there are. */
				_n('of %d store', 'of %d stores', total, 'dc-woocommerce-multi-vendor'),
				total
			),
	};

	const headers = {
		store_name: {
			label: __('Store', 'dc-woocommerce-multi-vendor'),
			type: 'record',
			iconKey: 'info_icon',
			titleLinkKey: 'info_link',
			descriptionKey: 'info_descriptions',
			badgesKey: 'info_badges',
		},
		lifetime_earning: {
			label: __('Lifetime earning', 'dc-woocommerce-multi-vendor'),
			type: 'currency',
			align: 'end',
			flex: '0 0 10rem',
			strong: true,
		},
		action: {
			key: 'action',
			type: 'action',
			label: __('Actions', 'dc-woocommerce-multi-vendor'),
			flex: '0 0 7rem',
			actions: [
				{
					label: __('Settings', 'dc-woocommerce-multi-vendor'),
					icon: 'setting',
					onClick: (row) => {
						window.location.href = getUrl(row.id, 'store', 'edit'); // replace href promita di
					},
				},
				{
					label: __('Storefront', 'dc-woocommerce-multi-vendor'),
					icon: 'storefront',
					onClick: (row) => {
						window.open(
							getUrl(row.id, 'store', 'view', row.store_slug),
							'_blank'
						);
					},
				},
			],
		},
	};
	const filters = [
		{
			key: 'created_at',
			label: __('Created', 'dc-woocommerce-multi-vendor'),
			type: 'date',
		},
	];
	const handleBulkAction = (action: string, selectedIds: []) => {
		if (!selectedIds.length) {
			return;
		}

		if (!action) {
			return;
		}

		axios({
			method: 'POST',
			url: getApiLink(multivendorxAppLocalizer, `stores/${selectedIds[0]}`),
			headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
			data: { action, ids: selectedIds },
		}).then(() => {
			doRefreshTableData({});
		});
	};
	const bulkActions = [
		{ label: __('Active', 'dc-woocommerce-multi-vendor'), value: 'active' },
		{ label: __('Under Review', 'dc-woocommerce-multi-vendor'), value: 'under_review' },
		{ label: __('Rejected', 'dc-woocommerce-multi-vendor'), value: 'rejected' },
		{ label: __('Suspended', 'dc-woocommerce-multi-vendor'), value: 'suspended' },
	];
	/** A `/stores` record as a table row; the sample stores go through it too, so they look like real ones. */
	const toInfoRow = (row: any) => ({
		...row,
		lifetime_earning: row.commission?.commission_total,
		info_icon: 'storefront',
		info_link: getUrl(row.id, 'store', 'edit'),
		info_descriptions: [
			{ value: row.email },
			{ value: row.primary_owner?.display_name },
			{
				label: __('Created', 'dc-woocommerce-multi-vendor'),
				value: formatDate(row.create_time),
			},
		],
		info_badges: [
			{
				text: formatStatusLabel(row.status),
				...statusLook(row.status),
			},
		],
	});
	const infoRows = rows.map(toInfoRow);

	const { props: gatedProps, hasNoRecords } = useNoRecordsYet({
		rows: infoRows,
		isLoading,
		onQueryUpdate: doRefreshTableData,
	});

	const tableProps = {
		headers,
		labels,
		variant: 'framed',
		search: { placeholder: __('Search stores…', 'dc-woocommerce-multi-vendor') },
		filters,
		format: multivendorxAppLocalizer.date_format,
		currency: {
			currencySymbol: multivendorxAppLocalizer.currency_symbol,
			priceDecimals: multivendorxAppLocalizer.price_decimals,
			decimalSeparator: multivendorxAppLocalizer.decimal_separator,
			thousandSeparator: multivendorxAppLocalizer.thousand_separator,
			currencyPosition: multivendorxAppLocalizer.currency_position,
		},
	};

	return (
		<ContainerComponent general>
			<ColumnComponent>
				<ListGate
					feature={{
						title: __('Stores', 'dc-woocommerce-multi-vendor'),
						description: '',
						icon: 'storefront',
					}}
					sample={
						<TableCard
							{...tableProps}
							rows={SAMPLE_STORES.map(toInfoRow)}
							totalRows={SAMPLE_STORES.length}
							categoryCounts={sampleCategoryCounts(
								SAMPLE_STORES,
								{
									active: __('Active', 'dc-woocommerce-multi-vendor'),
									under_review: __(
										'Under Review',
										'dc-woocommerce-multi-vendor'
									),
								},
								__('All', 'dc-woocommerce-multi-vendor')
							)}
						/>
					}
					isEmpty={hasNoRecords}
					empty={{
						heading: __('No stores yet', 'dc-woocommerce-multi-vendor'),
						description: __(
							'Each seller gets a store. They show here once sellers sign up from your registration page, or when you add one yourself.',
							'dc-woocommerce-multi-vendor'
						),
						actions: (
							<>
								{onAddStore && (
									<ButtonInput color="none"
										className="zyra-locked-button"
										onClick={onAddStore}
										text={__('Add a store', 'dc-woocommerce-multi-vendor')}
									/>
								)}
								<a
									className="zyra-locked-link"
									href="#&tab=settings&subtab=registration"
								>
									{__('Set up registration', 'dc-woocommerce-multi-vendor')}
								</a>
							</>
						),
						note: __(
							'A preview with sample stores. Yours show here once the first one is added.',
							'dc-woocommerce-multi-vendor'
						),
					}}
				>
					<TableCard
						{...tableProps}
						rows={infoRows}
						totalRows={totalRows}
						isLoading={isLoading}
						onQueryUpdate={gatedProps.onQueryUpdate}
						ids={rowIds}
						categoryCounts={categoryCounts}
						bulkActions={bulkActions}
						onBulkActionApply={(
							action: string,
							selectedIds: []
						) => {
							handleBulkAction(action, selectedIds);
						}}
						emptyState={{
							icon: 'marketplace',
							title: __('No stores yet', 'dc-woocommerce-multi-vendor'),
						}}
					/>
				</ListGate>
			</ColumnComponent>
		</ContainerComponent>
	);
};

export default StoreTable;
