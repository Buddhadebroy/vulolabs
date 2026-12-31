/* global multivendorxAppLocalizer */
import React, { useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';
import { ContainerComponent, ColumnComponent, NoticeManager } from '@zyra/components';
import { TableCard } from '@zyra/table';
import { QueryProps, TableRow } from '@/services/type';
import { formatDate, getUrl } from '@/services/commonFunction';

const ActivityTable = (React.FC = () => {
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
					message: __('Failed to load announcements', 'dc-woocommerce-multi-vendor'),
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
				/* translators: %d: how many activities there are. */
				_n('of %d activity', 'of %d activities', total, 'dc-woocommerce-multi-vendor'),
				total
			),
	};

	const headers = {
		title: {
			label: __('Activity', 'dc-woocommerce-multi-vendor'),
			type: 'record',
			iconKey: 'info_icon',
			descriptionKey: 'info_descriptions',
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
						icon: 'recent',
						title: __('No activity yet', 'dc-woocommerce-multi-vendor'),
					}}
				/>
			</ColumnComponent>
		</ContainerComponent>
	);
});

export default ActivityTable;
