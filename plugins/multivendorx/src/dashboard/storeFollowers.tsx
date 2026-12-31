/*global  multivendorxAppLocalizer*/
import React, { useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';
import { NavigatorHeaderComponent } from '@zyra/components';
import { QueryProps, TableCard, TableRow } from '@zyra/table';
import { formatDate } from '../services/commonFunction';

const StoreFollower: React.FC = () => {
	const [rows, setRows] = useState<TableRow[][]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [totalRows, setTotalRows] = useState<number>(0);

	const labels = {
		ofTotal: (total: number) =>
			sprintf(
				/* translators: %d: how many followers there are. */
				_n('of %d follower', 'of %d followers', total, 'dc-woocommerce-multi-vendor'),
				total
			),
	};

	const headers = {
		name: {
			label: __('Follower', 'dc-woocommerce-multi-vendor'),
			type: 'record',
			avatarTextKey: 'name',
			descriptionKey: 'info_descriptions',
		},
	};

	const infoRows = rows.map((row: any) => ({
		...row,
		info_descriptions: [
			{
				value: row.email,
			},
			{
				label: __('Follows since', 'dc-woocommerce-multi-vendor'),
				value: formatDate(row.date_followed),
			},
		],
	}));

	const doRefreshTableData = (query: QueryProps) => {
		setIsLoading(true);
		axios
			.get(getApiLink(multivendorxAppLocalizer, 'follow-stores'), {
				headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
				params: {
					store_id: multivendorxAppLocalizer.store_id,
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
				setRows([]);
				setTotalRows(0);
				setIsLoading(false);
				console.error(error);
			});
	};

	return (
		<>
			<NavigatorHeaderComponent
				headerTitle={__('Store Followers', 'dc-woocommerce-multi-vendor')}
				headerDescription={__(
					'See all your store followers, engage with them, and grow your loyal customer base.',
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
				showMenu={false}
				onQueryUpdate={doRefreshTableData}
				format={multivendorxAppLocalizer.date_format}
				emptyState={{
					icon: 'follow-store',
					title: __('No followers yet', 'dc-woocommerce-multi-vendor'),
				}}
			/>
		</>
	);
};

export default StoreFollower;
