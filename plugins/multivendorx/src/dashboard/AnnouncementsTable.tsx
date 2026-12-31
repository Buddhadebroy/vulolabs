/* global multivendorxAppLocalizer */
import React, { useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { statusLook } from '@zyra/components';
import { getApiLink } from '@zyra/core';
import { QueryProps, TableCard, TableRow } from '@zyra/table';
import {
	formatDate,
	formatStatusLabel,
	truncateText,
} from '../services/commonFunction';

const AnnouncementsTable = (React.FC = () => {
	const [rows, setRows] = useState<TableRow[][]>([]);
	const [totalRows, setTotalRows] = useState<number>(0);
	const [isLoading, setIsLoading] = useState(false);

	const labels = {
		ofTotal: (total: number) =>
			sprintf(
				/* translators: %d: how many announcements there are. */
				_n('of %d announcement', 'of %d announcements', total, 'dc-woocommerce-multi-vendor'),
				total
			),
	};

	const headers = {
		title: {
			label: __('Announcement', 'dc-woocommerce-multi-vendor'),
			type: 'record',
			iconKey: 'info_icon',
			descriptionKey: 'info_descriptions',
			badgesKey: 'info_badges',
		},
	};

	const infoRows = rows.map((row: any) => ({
		...row,
		info_icon: 'announcement',
		info_descriptions: [
			{
				value: truncateText(row.content, 20),
			},
			{ value: formatDate(row.date_created) },
		],
		info_badges: [
			{
				text: formatStatusLabel(row.status),
				...statusLook(row.status),
			},
		],
	}));
	const doRefreshTableData = (query: QueryProps) => {
		setIsLoading(true);

		axios
			.get(getApiLink(multivendorxAppLocalizer, 'announcements'), {
				headers: {
					'X-WP-Nonce': multivendorxAppLocalizer.nonce,
					withCredentials: true,
				},
				params: {
					page: query.paged,
					row: query.per_page,
					status: 'publish',
					store_id: multivendorxAppLocalizer?.store_id,
				},
			})
			.then((response) => {
				const items = response.data || [];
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
			<TableCard
				headers={headers}
				labels={labels}
				variant="framed"
				rows={infoRows}
				totalRows={totalRows}
				isLoading={isLoading}
				onQueryUpdate={doRefreshTableData}
				format={multivendorxAppLocalizer.date_format}
				showMenu={false}
				emptyState={{
					icon: 'announcement',
					title: __('No announcements yet', 'dc-woocommerce-multi-vendor'),
				}}
			/>
		</>
	);
});

export default AnnouncementsTable;
