/* global multivendorxAppLocalizer */
import React, { useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';
import { NoticeManager } from '@zyra/components';
import { QueryProps, TableCard, TableRow } from '@zyra/table';
import { formatDate, formatStatusLabel } from '../services/commonFunction';

const NotificationsTable = (React.FC = () => {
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
					store_id: multivendorxAppLocalizer?.store_id,
				},
			})
			.then((response) => {
				const items = response.data || [];
				setRows(items);
				setTotalRows(Number(response.headers['x-wp-total']) || 0);
				setIsLoading(false);
			})
			.catch((error) => {
				NoticeManager.add({
					title: __('Error', 'dc-woocommerce-multi-vendor'),
					message: __('Failed to load announcements', 'dc-woocommerce-multi-vendor'),
					type: 'error',
					position: 'float',
				});
				setRows([]);
				setTotalRows(0);
				setIsLoading(false);
				console.error(error);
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
		info_descriptions: [{ value: formatDate(row.date) }],
		info_badges: [
			...(row.type
				? [{ text: formatStatusLabel(row.type), color: 'gray' }]
				: []),
		],
	}));

	return (
		<TableCard
			headers={headers}
			labels={labels}
			variant="framed"
			rows={infoRows}
			totalRows={totalRows}
			isLoading={isLoading}
			onQueryUpdate={doRefreshTableData}
			showMenu={false}
			emptyState={{
				icon: 'notification',
				title: __('No notifications yet', 'dc-woocommerce-multi-vendor'),
			}}
		/>
	);
});

export default NotificationsTable;
