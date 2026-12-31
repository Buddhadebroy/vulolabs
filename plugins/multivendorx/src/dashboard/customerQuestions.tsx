/* global multivendorxAppLocalizer */
import React, { useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';

import { TextInput, TextAreaInput, ButtonInput } from '@zyra/inputs';
import {
	NoticeManager,
	FormGroupWrapperComponent,
	FormGroupComponent,
	PopupComponent,
	NavigatorHeaderComponent,
	statusLook,
} from '@zyra/components';
import { TableCard, TableRow, QueryProps, CategoryCount } from '@zyra/table';
import {
	dashNavigate,
	formatDate,
	formatLocalDate,
	formatStatusLabel,
} from '@/services/commonFunction';
import { useNavigate } from 'react-router-dom';

type StoreQueriesRow = {
	id: number;
	product_name: string;
	product_link: string;
	question_text: string;
	answer_text?: string | null;
	author_name?: string;
	question_date?: string;
	time_ago?: string;
	question_visibility?: string;
};

const CustomerQuestions: React.FC = () => {
	const [rows, setRows] = useState<TableRow[][]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [totalRows, setTotalRows] = useState<number>(0);
	const [rowIds, setRowIds] = useState<number[]>([]);
	const [categoryCounts, setCategoryCounts] = useState<
		CategoryCount[] | null
	>(null);

	const [selectedQueries, setSelectedQueries] =
		useState<StoreQueriesRow | null>(null);
	const [answer, setAnswer] = useState('');
	const [queries, setQueries] = useState('');
	const [saving, setSaving] = useState(false);
	const navigate = useNavigate();

	// Save answer
	const handleSaveAnswer = () => {
		if (!selectedQueries) {
			return;
		}
		setSaving(true);
		axios
			.post(
				getApiLink(
					multivendorxAppLocalizer,
					`customer-queries/${selectedQueries.id}`
				),
				{
					question_text: queries,
					answer_text: answer,
					question_visibility: 'public',
				},
				{ headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce } }
			)
			.then(() => {
				doRefreshTableData({});
				setSelectedQueries(null);
				setAnswer('');
				setSaving(false);
			})
			.catch(() => {
				NoticeManager.add({
					title: __('Error', 'dc-woocommerce-multi-vendor'),
					message: 'Failed to save answer',
					type: 'error',
					position: 'float',
				});
				setSaving(false);
			});
	};

	const fetchQueriesById = (id: number) => {
		return axios
			.get(getApiLink(multivendorxAppLocalizer, `customer-queries/${id}`), {
				headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
			})
			.then((response) => {
				const item = response.data;
				setSelectedQueries({
					id: item.id,
					product_name: item.product_name,
					product_link: item.product_link,
					question_text: item.question_text,
					answer_text: item.answer_text || '',
					author_name: item.author_name,
					question_date: item.question_date,
					question_visibility: item.question_visibility || 'public',
				});
				setQueries(item.question_text);
				setAnswer(item.answer_text || '');
			});
	};

	const labels = {
		ofTotal: (total: number) =>
			sprintf(
				/* translators: %d: how many questions there are. */
				_n('of %d question', 'of %d questions', total, 'dc-woocommerce-multi-vendor'),
				total
			),
	};

	const headers = {
		question_text: {
			label: __('Question', 'dc-woocommerce-multi-vendor'),
			type: 'record',
			iconKey: 'info_icon',
			descriptionKey: 'info_descriptions',
			badgesKey: 'info_badges',
		},
		answer_text: {
			label: __('Answer', 'dc-woocommerce-multi-vendor'),
			flex: '0 0 30%',
			render: (row: any) =>
				row.answer_text || (
					<span className="is-missing">
						{__('No answer yet', 'dc-woocommerce-multi-vendor')}
					</span>
				),
		},
		action: {
			key: 'action',
			type: 'action',
			label: __('Actions', 'dc-woocommerce-multi-vendor'),
			flex: '0 0 7rem',
			actions: [
				{
					label: __('Answer', 'dc-woocommerce-multi-vendor'),
					icon: 'answer',
					onClick: (row) => fetchQueriesById(row.id),
				},
				{
					label: __('Edit Product', 'dc-woocommerce-multi-vendor'),
					icon: 'edit',
					onClick: (row) =>
						dashNavigate(navigate, [
							'products',
							'edit',
							String(row.product_id),
						]),
				},
			],
		},
	};

	const infoRows = rows.map((row: any) => ({
		...row,
		info_icon: 'live-chat',
		info_descriptions: [
			{ value: row.store_name },
			{ value: row.product_name },
			{
				label: __('Asked by', 'dc-woocommerce-multi-vendor'),
				value: row.author_name,
			},
			{ value: formatDate(row.question_date) },
		],
		info_badges: [
			{
				text: formatStatusLabel(row.question_visibility),
				...statusLook(row.question_visibility),
			},
			{
				text: sprintf(
					/* translators: %d: number of votes. */
					_n(
						'%d vote',
						'%d votes',
						Number(row.total_votes) || 0,
						'dc-woocommerce-multi-vendor'
					),
					Number(row.total_votes) || 0
				),
				color: 'gray',
			},
		],
	}));
	const filters = [
		{
			key: 'questionVisibility',
			label: __('Status', 'dc-woocommerce-multi-vendor'),
			type: 'select',
			options: [
				{ label: __('All', 'dc-woocommerce-multi-vendor'), value: '' },
				{ label: __('Public', 'dc-woocommerce-multi-vendor'), value: 'public' },
				{ label: __('Private', 'dc-woocommerce-multi-vendor'), value: 'private' },
			],
		},
		{
			key: 'created_at',
			label: __('Created', 'dc-woocommerce-multi-vendor'),
			type: 'date',
		},
	];

	const doRefreshTableData = (query: QueryProps) => {
		setIsLoading(true);
		axios
			.get(getApiLink(multivendorxAppLocalizer, 'customer-queries'), {
				headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
				params: {
					page: query.paged || 1,
					row: query.per_page || 10,
					status: query.categoryFilter || '',
					search_value: query.searchValue || '',
					store_id: multivendorxAppLocalizer.store_id,
					start_date: query.filter?.created_at?.startDate
						? formatLocalDate(query.filter.created_at.startDate)
						: '',
					end_date: query.filter?.created_at?.endDate
						? formatLocalDate(query.filter.created_at.endDate)
						: '',
					question_visibility: query?.filter?.questionVisibility,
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
						value: 'has_answer',
						label: __('Answered', 'dc-woocommerce-multi-vendor'),
						count:
							Number(response.headers['x-wp-status-answered']) ||
							0,
					},
					{
						value: 'no_answer',
						label: __('Unanswered', 'dc-woocommerce-multi-vendor'),
						count:
							Number(
								response.headers['x-wp-status-unanswered']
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
	return (
		<>
			<NavigatorHeaderComponent
				headerTitle={__('Customer Questions', 'dc-woocommerce-multi-vendor')}
				headerDescription={__(
					'Track and respond to customer product questions.',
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
				categoryCounts={categoryCounts}
				filters={filters}
				format={multivendorxAppLocalizer.date_format}
				showMenu={false}
				emptyState={{
					icon: 'customer-queries',
					title: __('No questions yet', 'dc-woocommerce-multi-vendor'),
				}}
			/>
			{selectedQueries && (
				<PopupComponent
					open={selectedQueries}
					onClose={() => setSelectedQueries(null)}
					width={30}
					height="70%"
					className="popup-drawer"
					header={{
						icon: 'question',
						title: __('Answer Question', 'dc-woocommerce-multi-vendor'),
						description: __(
							'Ensure unanswered customer questions are addressed and helpful information is available to buyers.',
							'dc-woocommerce-multi-vendor'
						),
					}}
					footer={
						<ButtonInput
							buttons={[
								{
									icon: 'close',
									text: __('Cancel', 'dc-woocommerce-multi-vendor'),
									color: 'danger',
									onClick: () => setSelectedQueries(null),
								},
								{
									icon: 'save',
									text: saving
										? __('Saving...', 'dc-woocommerce-multi-vendor')
										: __('Save Answer', 'dc-woocommerce-multi-vendor'),
									disabled: saving,
									onClick: handleSaveAnswer,
								},
							]}
						/>
					}
				>
					<FormGroupWrapperComponent>
						<FormGroupComponent
							label={__('Question', 'dc-woocommerce-multi-vendor')}
							htmlFor="question"
						>
							<TextInput
								name="question"
								value={queries}
								onChange={(value) => setQueries(value)}
							/>
						</FormGroupComponent>

						<FormGroupComponent
							label={__('Answer', 'dc-woocommerce-multi-vendor')}
							htmlFor="ans"
						>
							<TextAreaInput
								name="answer"
								value={answer}
								onChange={(value) => setAnswer(value)}
							/>
						</FormGroupComponent>
					</FormGroupWrapperComponent>
				</PopupComponent>
			)}
		</>
	);
};

export default CustomerQuestions;
