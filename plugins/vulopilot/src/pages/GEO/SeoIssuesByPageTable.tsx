import { useEffect, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import {
	BadgeComponent,
	CardComponent,
	EntityCellComponent,
	ModuleGuardComponent,
	SectionComponent,
} from '@zyra/components';
import { TableCard, type RealtimeFilterConfig } from '@zyra/table';
import { formatWpDate } from '../../services/formatWpDate';
import { ChangeCell, ScoreCell } from '../../services/tableCells';
import { PRIORITY_SEVERITIES, Priority, PageRow } from './seoIssuesShared';
import { columns, tableRows } from '../../services/tableColumns';

/**
 * The fields of zyra TableCard's own internal query state this table reads back out of its `onQueryUpdate` callback.
 */
interface TableCardQuery {
	searchValue?: string;
	orderby?: string;
	order?: string;
	filter?: Record<string, unknown>;
}

const isPublished = (status: string): boolean => 'publish' === status.toLowerCase();

const formatStatusLabel = (status: string): string =>
	isPublished(status)
		? __('Published', 'vulopilot')
		: status
				.toLowerCase()
				.split(/[-_]/)
				.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
				.join(' ');

interface SeoIssuesByPageTableProps {
	rows: PageRow[];
	activeScannerIds: 'all' | string[];
	/** IssuesSection.tsx's own priority. */
	activePriority: Priority;
	scannerLabelMap: Map<string, string>;
	isLoading: boolean;
	hasError: boolean;
	/** "SEO Issues" by default - IssuesSection.tsx's own AEO/GEO callers pass "AEO Issues"/"GEO Issues" so this column reads correctly for whichever real check set is showing. */
	issuesColumnLabel?: string;
	/** Only set when `IssuesSection.tsx` itself got a `pageAnalysis` prop. */
	visibilityColumnLabel?: string;
	/** Only set alongside `visibilityColumnLabel`. */
	onExportCsv?: () => void;
	/** Only set by SeoTab.tsx's own SEO usage. */
	// eslint-disable-next-line no-unused-vars
	onAnalyze?: (postId: number) => void;
	/** SeoTab.tsx's own `analyzingPostId` - which row's panel (if any) is currently open. */
	activePostId?: number | null;
	/** Called with the ids of the pages the list shows (after its tab, priority and search filters) whenever they change. */
	// eslint-disable-next-line no-unused-vars
	onVisibleRowsChange?: (ids: number[]) => void;
	/** Only set by SeoTab.tsx's own SEO usage (`IssuesSection.tsx`'s own `pageScore` prop). */
	showScoreChange?: boolean;
	/** Only set by `IssuesSection.tsx`'s own `content` mode. */
	showContentScore?: boolean;
	/** Filter pills after the search box; the parent applies them (see `onQuery`). */
	filters?: RealtimeFilterConfig[];
	/** Called with the search and filters whenever they change. */
	// eslint-disable-next-line no-unused-vars
	onQuery?: (query: TableCardQuery) => void;
	/** Only set by `IssuesSection.tsx`'s own `content` mode (`RecentContentCard.tsx`). */
	// eslint-disable-next-line no-unused-vars
	onDelete?: (row: PageRow) => void;
	/** Only set alongside `onDelete` - which row's real delete request is currently in flight. */
	deletingId?: number | null;
}

/** Page/post-wise table. */
const SeoIssuesByPageTable = ({
	rows,
	activeScannerIds,
	activePriority,
	scannerLabelMap,
	isLoading,
	hasError,
	issuesColumnLabel = __('SEO Issues', 'vulopilot'),
	visibilityColumnLabel,
	onExportCsv,
	onAnalyze,
	activePostId,
	onVisibleRowsChange,
	showScoreChange,
	showContentScore,
	filters,
	onQuery,
	onDelete,
	deletingId,
}: SeoIssuesByPageTableProps) => {
	/** This table's OWN "Search pages…" box. */
	const [searchValue, setSearchValue] = useState('');
	const [isFiltered, setIsFiltered] = useState(false);
	/** This table's OWN sort state, read back out of TableCard's `onQueryUpdate`. */
	const [sortBy, setSortBy] = useState<string | null>(null);
	const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

	/** The category tab bar/priority stat cards narrow which PAGES appear. */
	const isAnyFilterActive = 'all' !== activeScannerIds || 'all' !== activePriority;

	const findingMatchesActiveFilters = (finding: PageRow['findings'][number]): boolean =>
		('all' === activeScannerIds || activeScannerIds.includes(finding.scanner_id)) &&
		('all' === activePriority || PRIORITY_SEVERITIES[activePriority].includes(finding.severity));

	const getRowFindings = (row: PageRow) =>
		isAnyFilterActive ? row.findings.filter(findingMatchesActiveFilters) : row.findings;

	/** "2 issues: Meta Descriptions, SEO": which checks flagged this page, the first two by name. */
	const describeIssues = (row: PageRow): string | null => {
		const findings = getRowFindings(row);

		if (0 === findings.length) {
			return null;
		}

		const labels = Array.from(new Set(findings.map((finding) => finding.scanner_id))).map(
			(scannerId) => scannerLabelMap.get(scannerId) || scannerId
		);
		const shown = labels.slice(0, 2).join(', ');
		const remaining = labels.length - 2;

		return sprintf(
			/* translators: 1: number of open findings on this page; 2: names of the checks that flagged it. */
			_n('%1$d issue: %2$s', '%1$d issues: %2$s', findings.length, 'vulopilot'),
			findings.length,
			remaining > 0
				? sprintf(
						/* translators: 1: the first two check names; 2: how many more there are. */
						__('%1$s +%2$d', 'vulopilot'),
						shown,
						remaining
					)
				: shown
		);
	};

	const rowMatchesFilter = (row: PageRow): boolean =>
		!isAnyFilterActive || getRowFindings(row).length > 0;

	const rowMatchesSearch = (row: PageRow): boolean =>
		'' === searchValue.trim() ||
		row.title.toLowerCase().includes(searchValue.trim().toLowerCase());

	/** `Table.tsx` does not re-sort `rows`. */
	const sortRowsByVisibility = (unsorted: PageRow[]): PageRow[] => {
		if ('visibility_score' !== sortBy) {
			return unsorted;
		}

		const direction = 'asc' === sortOrder ? 1 : -1;

		return [...unsorted].sort((a, b) => {
			const scoreA = a.visibilityScore;
			const scoreB = b.visibilityScore;

			if (null == scoreA && null == scoreB) {
				return 0;
			}
			if (null == scoreA) {
				return 1;
			}
			if (null == scoreB) {
				return -1;
			}

			return (scoreA - scoreB) * direction;
		});
	};

	const visibleRows = sortRowsByVisibility(
		rows.filter((row) => rowMatchesFilter(row) && rowMatchesSearch(row))
	);

	const isEmptyForTab = !isLoading && 0 === visibleRows.length && '' === searchValue.trim() && !isFiltered;

	// Tells the parent which pages are on screen, so its detail panel can follow the list.
	const visibleKey = isLoading ? '' : visibleRows.map((row) => row.id).join(',');

	useEffect(() => {
		if (!isLoading) {
			onVisibleRowsChange?.(visibleRows.map((row) => row.id));
		}
		// `onVisibleRowsChange` is a fresh function every render; re-run only when the shown pages change.
	}, [visibleKey, isLoading]);

	if (hasError) {
		return (
			<CardComponent
				title={__('Pages & Posts', 'vulopilot')}
				titleIcon="error"
				desc={__('SEO issues broken down by the page or post they were found on.', 'vulopilot')}
			>
				<ModuleGuardComponent
					icon="error"
					title={__('Could not load these issues', 'vulopilot')}
					desc={__(
						'Something went wrong fetching this data. Please try again.',
						'vulopilot'
					)}
				/>
			</CardComponent>
		);
	}

	const heading = {
		title: __('Pages & Posts', 'vulopilot'),
		description: __('Findings from your most recent scans, grouped by check.', 'vulopilot'),
	};

	// The "nice work, nothing to fix" state only replaces the table when there is nothing to show and no search is on.
	if (isEmptyForTab) {
		return (
			<>
				<SectionComponent variant="list" title={heading.title} desc={heading.description} />
				<ModuleGuardComponent
					variant="cards"
					tone="success"
					icon="page1"
					title={__('Nothing here right now', 'vulopilot')}
					desc={
						!isAnyFilterActive
							? sprintf(
									/* translators: %s: e.g. "SEO", "AEO", "GEO" - issuesColumnLabel with " Issues" stripped off. */
									__(
										'No open %s issues on any page or post right now - nice work.',
										'vulopilot'
									),
									issuesColumnLabel.replace(/ Issues$/, '')
								)
							: __('No pages or posts currently have this specific issue.', 'vulopilot')
					}
				/>
			</>
		);
	}

	return (
		<TableCard
			{...heading}
			variant="framed"
			showMenu={false}
			activeRowId={activePostId ?? undefined}
			search={{ placeholder: __('Search pages…', 'vulopilot') }}
			filters={filters}
			labels={{
				ofTotal: (total: number) =>
					sprintf(
						/* translators: %d: how many pages are listed. */
						_n('of %d page', 'of %d pages', total, 'vulopilot'),
						total
					),
			}}
			buttonActions={
				onExportCsv
					? [
							{
								label: __('Export CSV', 'vulopilot'),
								icon: 'export',
								color: 'secondary',
								onClick: onExportCsv,
							},
						]
					: undefined
			}
			onQueryUpdate={(query: TableCardQuery) => {
				setSearchValue(query.searchValue ?? '');
				setSortBy(query.orderby || null);
				setSortOrder('asc' === query.order ? 'asc' : 'desc');
				setIsFiltered(Object.keys(query.filter ?? {}).length > 0);
				onQuery?.(query);
			}}
			headers={columns<PageRow>({
				title: {
					label: __('Page', 'vulopilot'),
					render: (row) => {
						const issues = describeIssues(row);

						return (
							<EntityCellComponent
								title={row.title || __('(no title)', 'vulopilot')}
								href={row.editLink}
								tile={row.categoryIcon ? { icon: row.categoryIcon } : undefined}
								badges={
									<BadgeComponent
										color={isPublished(row.status) ? 'green' : 'gray'}
										text={formatStatusLabel(row.status)}
									/>
								}
								separator="dots"
								details={[
									...(row.categoryLabel ? [{ text: row.categoryLabel }] : []),
									{ text: formatWpDate(row.date) },
									...(undefined !== row.wordCount
										? [
												{
													text: sprintf(
														/* translators: %s: number of words in the page. */
														_n('%s word', '%s words', row.wordCount, 'vulopilot'),
														row.wordCount.toLocaleString()
													),
												},
											]
										: []),
									...(issues ? [{ text: issues }] : []),
								]}
							/>
						);
					},
				},
				...(visibilityColumnLabel
					? {
							visibility_score: {
								label: visibilityColumnLabel,
								flex: '0 0 10rem',
								isSortable: true,
								render: (row: PageRow) => <ScoreCell score={row.visibilityScore} />,
							},
						}
					: {}),
				...(showScoreChange
					? {
							seo_score: {
								label: __('SEO Score', 'vulopilot'),
								flex: '0 0 7rem',
								render: (row: PageRow) => <ScoreCell score={row.seoScore} />,
							},
							seo_score_change: {
								label: __('Change', 'vulopilot'),
								flex: '0 0 7rem',
								render: (row: PageRow) => (
									<ChangeCell
										change={row.seoScoreChange}
										steady={
											undefined === row.seoScoreChange ? '–' : __('No change', 'vulopilot')
										}
									/>
								),
							},
						}
					: {}),
				...(showContentScore
					? {
							content_quality_score: {
								label: __('Score', 'vulopilot'),
								flex: '0 0 6rem',
								render: (row: PageRow) => <ScoreCell score={row.contentQualityScore} />,
							},
						}
					: {}),
				action: {
					label: __('Action', 'vulopilot'),
					type: 'action',
					flex: onDelete ? '0 0 11rem' : '0 0 9.25rem',
					actions: [
						{
							label: (row) =>
								deletingId === row.id ? __('Deleting…', 'vulopilot') : __('Delete', 'vulopilot'),
							icon: 'delete',
							hidden: () => !onDelete,
							onClick: (row) => {
								if (deletingId !== row.id) {
									onDelete?.(row);
								}
							},
						},
						{
							type: 'button',
							label: (row) =>
								row.id === activePostId
									? __('Showing', 'vulopilot')
									: __('More Details', 'vulopilot'),
							color: (row) => (row.id === activePostId ? 'primary' : 'text-primary'),
							hidden: () => !onAnalyze,
							onClick: (row) => onAnalyze?.(row.id),
						},
					],
				},
			})}
			rows={tableRows(visibleRows)}
			ids={visibleRows.map((row) => row.id)}
			totalRows={visibleRows.length}
			isLoading={isLoading}
			emptyMessage={
				'' !== searchValue.trim()
					? sprintf(
							/* translators: %s: the search text typed into the "Search pages…" box above. */
							__('No pages or posts match "%s".', 'vulopilot'),
							searchValue.trim()
						)
					: __('No pages or posts match this filter.', 'vulopilot')
			}
			emptyState={{ icon: 'page1' }}
		/>
	);
};

export default SeoIssuesByPageTable;
