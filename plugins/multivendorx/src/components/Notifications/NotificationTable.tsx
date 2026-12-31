/* global multivendorxAppLocalizer */
import React, { useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';
import { ContainerComponent, ColumnComponent, NoticeManager } from '@zyra/components';
import { TableCard, TableRow, QueryProps } from '@zyra/table';
import {
	formatDate,
	formatStatusLabel,
	getUrl,
} from '@/services/commonFunction';

const NotificationTable = (React.FC = () => {
	const [rows, setRows] = useState<TableRow[][]>([]);
	const [totalRows, setTotalRows] = useState(0);
	const [isLoading, setIsLoading] = useState(false);

	const doRefreshTableData = (query: QueryProps) => {
		setIsLoading(true);

		axios
			.get(getApiLink(multivendorxAppLocalizer, 'notifications'), {
				headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
				params: {
					page: query.paged || 1,
					row: query.per_page || 10,
					notification: true,
				},
			})
			.then((response) => {
				const items = response.data || [];

				setRows(items);
				setTotalRows(Number(response.headers['x-wp-total']) || 0);
				setIsLoading(false);
			})
			.catch((error) => {
				console.error('Failed to fetch announcements', error);
				NoticeManager.add({
					title: __('Error', 'dc-woocommerce-multi-vendor'),
					message: __('Failed to load notifications', 'dc-woocommerce-multi-vendor'),
					type: 'error',
					position: 'float',
				});
				setRows([]);
				setTotalRows(0);
				setIsLoading(false);
			});
	};

	const labels = {
		ofTotal: (total: number) =>
			sprintf(
				/* translators: %d: how many notifications there are. */
				_n('of %d notification', 'of %d notifications', total, 'dc-woocommerce-multi-vendor'),
				total
			),
	};

	const headers = {
		title: {
			label: __('Notification', 'dc-woocommerce-multi-vendor'),
			type: 'record',
			iconKey: 'info_icon',
			descriptionKey: 'info_descriptions',
			badgesKey: 'info_badges',
		},
	};

	const infoRows = rows.map((row: any) => ({
		...row,
		info_icon: 'notification',
		info_descriptions: [
			{
				value: (
					<a
						href={getUrl(row.store_id, 'store', 'edit')}
						className="link-item"
					>
						{row.store_name}
					</a>
				),
			},
			{ value: formatDate(row.created_at) },
		],
		info_badges: [
			{
				text: formatStatusLabel(row.type),
				color: 'gray',
			},
		],
	}));

	return (
		<ContainerComponent>
			<ColumnComponent>
				<TableCard
					headers={headers}
					variant="framed"
					labels={labels}
					rows={infoRows}
					totalRows={totalRows}
					isLoading={isLoading}
					onQueryUpdate={doRefreshTableData}
					format={multivendorxAppLocalizer.date_format}
					showMenu={false}
					emptyState={{
						icon: 'notification',
						title: __('No notifications yet', 'dc-woocommerce-multi-vendor'),
					}}
				/>
			</ColumnComponent>
		</ContainerComponent>
	);
});

export default NotificationTable;
