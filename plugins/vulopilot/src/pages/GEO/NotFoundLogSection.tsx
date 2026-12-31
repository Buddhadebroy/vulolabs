/* global vulopilotAppLocalizer */
import { useState } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink, sendApiResponse } from '@zyra/core';
import {
	CardComponent,
	ColumnComponent,
	EntityCellComponent,
	IconComponent,
	ModuleGuardComponent,
	NoticeManager,
	PopupComponent,
	ContainerComponent,
	FormGroupWrapperComponent,
	FormGroupComponent,
	ConfirmPopupComponent,
} from '@zyra/components';
import { ButtonInput, TextInput } from '@zyra/inputs';
import { TableCard, TableRow } from '@zyra/table';
import { useApiList } from '../../services/useApiList';
import { formatWpDate } from '../../services/formatWpDate';
import { columns } from '../../services/tableColumns';

/** `wp_vulopilot_not_found_logs` rows - NotFoundLogger's own real 404 visit log. */
interface NotFoundLogRow extends TableRow {
	id: number;
	requested_path: string;
	referrer: string | null;
	hit_count: number;
	last_seen_at: string;
	// AbstractRepository's `SELECT *` comes back through $wpdb as a numeric STRING, not a real number/boolean.
	is_system: 0 | 1 | '0' | '1';
	// NotFoundLogs::get_items() computes this - a real PHP bool, not a `$wpdb`-string field.
	has_redirect: boolean;
	// NotFoundLogs::get_items() computes this per request - a live count, not a stored column.
	inlink_count: number;
	// The referrer this 404 was FIRST seen from - falls back to the most recent referrer for rows older than this column.
	first_referrer: string | null;
}

/** See NotFoundLogRow.is_system's own comment. */
const isSystemLog = (row: Pick<NotFoundLogRow, 'is_system'>): boolean =>
	1 === Number(row.is_system);

/** Only a missing page that has no redirect yet can get one; nobody redirects a broken theme file. */
const canRedirect = (row: NotFoundLogRow): boolean => !isSystemLog(row) && !row.has_redirect;

const isExternal = (url: string): boolean => !url.startsWith(vulopilotAppLocalizer.site_url);

/** "404s" inner section of the merged "Crawl & URLs" tab. */
const NotFoundLogSection = () => {
	const [convertingLog, setConvertingLog] = useState<NotFoundLogRow | null>(
		null
	);
	const [convertTargetUrl, setConvertTargetUrl] = useState('');
	const [isConverting, setIsConverting] = useState(false);

	const [bulkDismissIds, setBulkDismissIds] = useState<(string | number)[] | null>(null);
	const [isBulkApplying, setIsBulkApplying] = useState(false);

	const [sortBy, setSortBy] = useState<'hit_count' | 'last_seen_at'>('hit_count');

	// "All/Content/System" status pill bar.
	const notFoundLogs = useApiList<NotFoundLogRow>(
		'not-found-logs',
		{ orderby: sortBy, order: 'desc' },
		{
			key: 'is_system',
			options: [
				{ label: __('All', 'vulopilot'), value: 'all' },
				{ label: __('Content', 'vulopilot'), value: '0' },
				{ label: __('System', 'vulopilot'), value: '1' },
			],
		}
	);

	const handleDismissLog = (row: NotFoundLogRow) => {
		sendApiResponse(
			vulopilotAppLocalizer,
			getApiLink(vulopilotAppLocalizer, `not-found-logs/${row.id}/delete`),
			{}
		).then((response) => {
			if (response) {
				notFoundLogs.refetch();
			}
		});
	};

	const handleBulkActionApply = (action: string, selectedIds: (string | number)[]) => {
		if (!selectedIds.length) {
			return;
		}

		if ('dismiss' === action) {
			setBulkDismissIds(selectedIds);
		}
	};

	const handleConfirmBulkDismiss = async () => {
		if (!bulkDismissIds) {
			return;
		}

		const ids = bulkDismissIds;

		setBulkDismissIds(null);
		setIsBulkApplying(true);

		let failed = 0;

		for (const id of ids) {
			try {
				const response = await sendApiResponse(
					vulopilotAppLocalizer,
					getApiLink(vulopilotAppLocalizer, `not-found-logs/${id}/delete`),
					{}
				);

				if (!response) {
					failed++;
				}
			} catch {
				failed++;
			}
		}

		NoticeManager.add({
			uniqueKey: 'vulopilot-not-found-log-bulk-dismiss',
			type: failed ? 'error' : 'success',
			position: 'float',
			message: failed
				? sprintf(
					/* translators: %d: number of log entries that failed to dismiss. */
					_n('%d entry could not be dismissed.', '%d entries could not be dismissed.', failed, 'vulopilot'),
					failed
				)
				: __('Selected entries dismissed.', 'vulopilot'),
		});

		notFoundLogs.refetch();
		setIsBulkApplying(false);
	};

	const openConvertPopup = (row: NotFoundLogRow) => {
		setConvertingLog(row);
		setConvertTargetUrl('');
	};

	const closeConvertPopup = () => {
		setConvertingLog(null);
		setConvertTargetUrl('');
	};

	const handleConvertLog = () => {
		if (!convertingLog || '' === convertTargetUrl.trim()) {
			return;
		}

		setIsConverting(true);

		sendApiResponse(
			vulopilotAppLocalizer,
			getApiLink(
				vulopilotAppLocalizer,
				`not-found-logs/${convertingLog.id}/convert`
			),
			{ target_url: convertTargetUrl }
		)
			.then((response) => {
				NoticeManager.add({
					uniqueKey: 'vulopilot-log-convert',
					type: response ? 'success' : 'error',
					position: 'float',
					message: response
						? __(
							'Redirect created from this log entry.',
							'vulopilot'
						)
						: __(
							'Could not create a redirect - a redirect for this path may already exist.',
							'vulopilot'
						),
				});

				if (response) {
					closeConvertPopup();
					notFoundLogs.refetch();
				}
			})
			.finally(() => setIsConverting(false));
	};

	return (
		<ContainerComponent>
			<ColumnComponent>
				{notFoundLogs.error ? (
					<CardComponent title={__('404 Log', 'vulopilot')} titleIcon="link">
						<ModuleGuardComponent
							icon="error"
							title={__('Could not load the 404 log', 'vulopilot')}
							desc={notFoundLogs.error}
						/>
					</CardComponent>
				) : (
					<TableCard
						variant="framed"
						title={__('404 Log', 'vulopilot')}
						description={__(
							'Every address visitors asked for that does not exist: missing pages, and theme, plugin or system files. Only a missing page can be turned into a redirect.',
							'vulopilot'
						)}
						labels={{
							ofTotal: (total: number) =>
								sprintf(
									/* translators: %d: how many missing addresses there are. */
									_n('of %d missing URL', 'of %d missing URLs', total, 'vulopilot'),
									total
								),
						}}
						search={{
							placeholder: __('Search missing URLs…', 'vulopilot'),
						}}
						filters={[
							{
								key: 'sort_by',
								label: __('Sort by', 'vulopilot'),
								type: 'select',
								size: 10,
								options: [
									{ label: __('Most hits', 'vulopilot'), value: 'hit_count' },
									{ label: __('Most recent', 'vulopilot'), value: 'last_seen_at' },
								],
							},
						]}
						headers={columns<NotFoundLogRow>({
							requested_path: {
								label: __('Requested URL', 'vulopilot'),
								render: (row) => (
									<EntityCellComponent
										tile={
											isSystemLog(row)
												? { icon: 'setting', color: 'gray' }
												: { icon: 'broken-link', color: 'red' }
										}
										title={<span title={row.requested_path}>{row.requested_path}</span>}
										separator="dots"
										details={[
											{
												text: isSystemLog(row)
													? __('System', 'vulopilot')
													: __('Content', 'vulopilot'),
											},
											{
												text: sprintf(
													/* translators: %d: real number of hits. */
													_n('%d hit', '%d hits', Number(row.hit_count), 'vulopilot'),
													Number(row.hit_count)
												),
											},
											{
												text: formatWpDate(row.last_seen_at),
												title: __('Last seen', 'vulopilot'),
											},
										]}
									/>
								),
							},
							inlink_count: {
								label: __('No. of all inlinks', 'vulopilot'),
								align: 'end',
								flex: '0 0 11rem',
								strong: true,
								render: (row) => {
									const count = Number(row.inlink_count || 0);

									return <span className={count ? undefined : 'is-none'}>{count}</span>;
								},
							},
							first_found_at: {
								label: __('First found at', 'vulopilot'),
								flex: '0 0 20%',
								render: ({ first_referrer: referrer }) =>
									referrer ? (
										<a
											href={referrer}
											className="link-item"
											target="_blank"
											rel="noopener noreferrer"
											title={referrer}
										>
											{referrer.replace(/^https?:\/\//, '')}
											{isExternal(referrer) && (
												<>
													{' '}
													<IconComponent name="external" aria-hidden="true" />
												</>
											)}
										</a>
									) : (
										<span className="is-none">
											{__('No referrer, likely a direct visit', 'vulopilot')}
										</span>
									),
							},
							actions: {
								label: __('Actions', 'vulopilot'),
								type: 'action',
								flex: '0 0 15.5rem',
								actions: [
									{
										type: 'button',
										color: 'text-primary',
										label: __('Dismiss', 'vulopilot'),
										onClick: handleDismissLog,
									},
									{
										type: 'button',
										color: 'secondary',
										label: __('Create redirect', 'vulopilot'),
										hidden: (row) => !canRedirect(row),
										onClick: openConvertPopup,
									},
									{
										type: 'note',
										label: (row) =>
											isSystemLog(row)
												? __('No redirect needed', 'vulopilot')
												: __('Redirect exists', 'vulopilot'),
										hidden: canRedirect,
									},
								],
							},
						})}
						rows={notFoundLogs.data}
						ids={notFoundLogs.data.map((row) => row.id)}
						totalRows={notFoundLogs.total}
						matchingIds={notFoundLogs.fetchMatchingIds}
						// The API counts content and system separately; "All" is both, whichever pill is chosen.
						categoryCounts={notFoundLogs.categoryCounts.map((cat) =>
							'all' === cat.value
								? {
									...cat,
									count: notFoundLogs.categoryCounts.reduce((sum, { count }) => sum + Number(count), 0),
								}
								: cat
						)}
						isLoading={notFoundLogs.isLoading || isBulkApplying}
						onQueryUpdate={(query) => {
							const nextSortBy = (query.filter as Record<string, string> | undefined)?.sort_by;

							setSortBy('last_seen_at' === nextSortBy ? 'last_seen_at' : 'hit_count');
							notFoundLogs.onQueryUpdate(query);
						}}
						bulkActions={[
							{ label: __('Dismiss', 'vulopilot'), value: 'dismiss' },
						]}
						onBulkActionApply={handleBulkActionApply}
						emptyState={{
							icon: 'page',
							title: __('No 404s logged yet', 'vulopilot'),
							description: (
								<>
									{__('Turn on "Log 404s" in ', 'vulopilot')}
									<a
										href={`${vulopilotAppLocalizer.admin_url}#&tab=settings&subtab=seo-content`}
										className="not-found-settings-link"
									>
										{__('Settings → Scanning → SEO', 'vulopilot')}
									</a>
									{__(
										' to start tracking missing-page visits.',
										'vulopilot'
									)}
								</>
							),
						}}
					/>
				)}
			</ColumnComponent>

			<PopupComponent
				open={!!convertingLog}
				onClose={closeConvertPopup}
				width={28}
				height="50%"
				header={{
					title: __('Create redirect', 'vulopilot'),
				}}
				footer={
					<ButtonInput
						buttons={[
							{
								text: __('Save', 'vulopilot'),
								icon: 'save',
								onClick: handleConvertLog,
								disabled:
									isConverting || '' === convertTargetUrl.trim(),
							},
						]}
					/>
				}
			>
				<FormGroupWrapperComponent>
					<FormGroupComponent
						label={__('Old page url', 'vulopilot')}
					>
						<TextInput
							name="convert_source_path"
							inputLabel={__('From (path)', 'vulopilot')}
							placeholder={__('/old-page/', 'vulopilot')}
							value={convertingLog?.requested_path ?? ''}
							disabled
							onChange={() => { }}
						/>
					</FormGroupComponent>

					<FormGroupComponent
						label={__('New page url', 'vulopilot')}
					>
						<TextInput
							name="convert_target_url"
							inputLabel={__('To', 'vulopilot')}
							placeholder={__(
								'https://example.com/new-page/',
								'vulopilot'
							)}
							value={convertTargetUrl}
							onChange={(newValue) =>
								setConvertTargetUrl(newValue as string)
							}
						/>
					</FormGroupComponent>
				</FormGroupWrapperComponent>
			</PopupComponent>

			<PopupComponent
				position="lightbox"
				open={!!bulkDismissIds}
				onClose={() => setBulkDismissIds(null)}
				width={31.25}
				height="auto"
			>
				<ConfirmPopupComponent
					title={__('Dismiss entries', 'vulopilot')}
					message={sprintf(
						/* translators: %d: number of selected log entries. */
						_n(
							'Dismiss %d selected entry? This cannot be undone.',
							'Dismiss %d selected entries? This cannot be undone.',
							bulkDismissIds?.length ?? 0,
							'vulopilot'
						),
						bulkDismissIds?.length ?? 0
					)}
					confirmText={__('Dismiss', 'vulopilot')}
					cancelText={__('Cancel', 'vulopilot')}
					onConfirm={handleConfirmBulkDismiss}
					onCancel={() => setBulkDismissIds(null)}
					confirmIcon="close"
				/>
			</PopupComponent>
		</ContainerComponent>
	);
};

export default NotFoundLogSection;
