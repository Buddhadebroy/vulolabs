/* global multivendorxAppLocalizer */
import React, { useEffect, useState } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';
import {
	AnalyticsComponent,
	CardComponent,
	ColumnComponent,
	ListComponent,
	ContainerComponent,
	statusLook,
} from '@zyra/components';
import { TableCard, TableRow, QueryProps, CategoryCount } from '@zyra/table';
import {
	Cell,
	Legend,
	Pie,
	PieChart,
	ResponsiveContainer,
	Tooltip,
} from 'recharts';
import axios from 'axios';
import {
	formatCurrency,
	formatLocalDate,
	getUrl,
	formatDate,
} from '../../services/commonFunction';
import Counter from '@/services/Counter';

type OverViewItem = {
	id: string;
	label: string;
	count: number;
	icon: string;
};

const StoreReport: React.FC = () => {
	const [isLoading, setIsLoading] = useState(false);
	const [rowIds, setRowIds] = useState<number[]>([]);
	const [rows, setRows] = useState<TableRow[][]>([]);
	const [totalRows, setTotalRows] = useState<number>(0);
	const [categoryCounts, setCategoryCounts] = useState<
		CategoryCount[] | null
	>(null);
	const [overviewData, setOverviewData] = useState<OverViewItem[]>([]);
	const [pieData, setPieData] = useState<{ name: string; value: number }[]>(
		[]
	);

	useEffect(() => {
		const fetchOverviewAndPie = async () => {
			try {
				const response = await axios.get(
					getApiLink(multivendorxAppLocalizer, 'stores'),
					{
						headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
						params: {
							page: 1,
							row: 1000,
						},
					}
				);

				const items = response.data || [];

				// 🔹 Pie data
				const pieChartData = items
					.filter(
						(store) =>
							store.commission &&
							store.commission.commission_total > 0
					)
					.map((store) => ({
						name: `${store.store_name} (${formatCurrency(
							store.commission.commission_total
						)})`,
						value: store.commission.commission_total,
					}));

				setPieData(pieChartData);
				setOverviewData([
					{
						id: 'all',
						label: __('All Stores', 'dc-woocommerce-multi-vendor'),
						count: Number(response.headers['x-wp-total']) || 0,
						icon: 'storefront blue',
					},
					{
						id: 'active',
						label: __('Active Stores', 'dc-woocommerce-multi-vendor'),
						count:
							Number(response.headers['x-wp-status-active']) || 0,
						icon: 'store-policy green',
					},
					{
						id: 'pending',
						label: __('Pending Stores', 'dc-woocommerce-multi-vendor'),
						count:
							Number(response.headers['x-wp-status-pending']) ||
							0,
						icon: 'pending yellow',
					},
					{
						id: 'deactivated',
						label: __('Deactivated Stores', 'dc-woocommerce-multi-vendor'),
						count:
							Number(
								response.headers['x-wp-status-deactivated']
							) || 0,
						icon: 'close-delete red',
					},
				]);
			} catch (e) {
				setPieData([]);
				setOverviewData([]);
				console.error(e);
			}
		};

		fetchOverviewAndPie();
	}, []);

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
			descriptionKey: 'info_descriptions',
			badgesKey: 'info_badges',
		},
		commission_summary: {
			label: __('Commission summary', 'dc-woocommerce-multi-vendor'),
			flex: '0 0 31%',
			render: (row) => {
				const earningItems = [
					{
						label: __('Order total', 'dc-woocommerce-multi-vendor'),
						value: formatCurrency(row.commission?.total_order_amount),
					},
					{
						label: __('Shipping', 'dc-woocommerce-multi-vendor'),
						value: formatCurrency(row.commission?.shipping_amount),
					},
					{
						label: __('Tax', 'dc-woocommerce-multi-vendor'),
						value: formatCurrency(row.commission?.tax_amount),
					},
					{
						label: __('Store commission', 'dc-woocommerce-multi-vendor'),
						value: formatCurrency(row.commission?.commission_total),
					},
				];

				return (
					<ListComponent
						variant="summary"
						items={earningItems}
						moreLabel={__('More', 'dc-woocommerce-multi-vendor')}
						lessLabel={__('Less', 'dc-woocommerce-multi-vendor')}
					/>
				);
			},
		},
		admin_earning: {
			label: __('Admin earnings', 'dc-woocommerce-multi-vendor'),
			align: 'end',
			flex: '0 0 10rem',
			strong: true,
			render: (row) =>
				formatCurrency(
					Number(row.commission?.total_order_amount || 0) -
					Number(row.commission?.commission_total || 0)
				),
		},
	};

	const filters = [
		{
			key: 'created_at',
			label: __('Created', 'dc-woocommerce-multi-vendor'),
			type: 'date',
		},
	];

	// Build info rows for the info-type first column
	const infoRows = rows.map((row: any) => ({
		...row,
		info_icon: 'storefront',
		info_descriptions: [
			{
				label: __('Since', 'dc-woocommerce-multi-vendor'),
				value: formatDate(row.date),
			},
			{
				value: row.email,
			},
			{
				value: row.primary_owner?.display_name && (
					<a
						href={getUrl(row.primary_owner.ID, 'user')}
						className="link-item"
					>
						{row.primary_owner.display_name}
					</a>
				),
			},
			{ value: row.primary_owner?.user_email },
		],
		info_badges: [
			{
				text: row.status_label || row.status || '—',
				...statusLook(row.status),
			},
		],
	}));

	return (
		<>
			<ContainerComponent>
				<ColumnComponent grid={5}>
					<AnalyticsComponent
						cols={2}
						data={overviewData.map((item) => ({
							icon: item.icon,
							number: <Counter value={item.count} />,
							text: __(item.label, 'dc-woocommerce-multi-vendor'),
						}))}
						isLoading={isLoading}
					/>
				</ColumnComponent>
				<ColumnComponent grid={7}>
					<CardComponent
						title={__('Top revenue generating stores', 'dc-woocommerce-multi-vendor')}
						titleIcon="star"
						desc="Compare store contributions to total marketplace revenue."
					>
						<ResponsiveContainer width="100%" height={300}>
							<PieChart>
								{pieData.length > 0 && (
									<Pie
										data={pieData}
										cx="50%"
										cy="50%"
										outerRadius={100}
										dataKey="value"
									>
										{pieData.map((entry, index) => (
											<Cell
												key={`cell-${index}`}
												className={`admin-color${index + 2}`}
											/>
										))}
									</Pie>
								)}

								<Tooltip
									formatter={(value: number) =>
										formatCurrency(value)
									}
								/>
								<Legend />
							</PieChart>
						</ResponsiveContainer>
					</CardComponent>
				</ColumnComponent>

				<CardComponent
					title={__('Account Overview', 'dc-woocommerce-multi-vendor')}
					titleIcon="analytics"
					desc="Monitor store status, ownership, commissions, and admin earnings at a glance. elit."
				>
					<TableCard
						headers={headers}
						labels={labels}
						rows={infoRows}
						totalRows={totalRows}
						isLoading={isLoading}
						onQueryUpdate={doRefreshTableData}
						ids={rowIds}
						categoryCounts={categoryCounts}
						search={{ placeholder: __('Search stores…', 'dc-woocommerce-multi-vendor') }}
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
							icon: 'store-analytics',
							title: __('No stores to report yet', 'dc-woocommerce-multi-vendor'),
						}}
					/>
				</CardComponent>
			</ContainerComponent>
		</>
	);
};

export default StoreReport;