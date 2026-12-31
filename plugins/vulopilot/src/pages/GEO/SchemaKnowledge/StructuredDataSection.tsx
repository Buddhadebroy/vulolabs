import { useEffect, useMemo, useState } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { scrollToId } from '@zyra/core';
import {
	CardComponent,
	ColumnComponent,
	EntityCellComponent,
	BadgeComponent,
	ListComponent,
} from '@zyra/components';
import { TableCard } from '@zyra/table';
import { fetchOpenFindingsFor, buildEditLink } from '../seoIssuesShared';
import { SEO_ISSUE_QUERY_PARAM, getEditorTargetForScanner } from '../../../services/seoIssueEditorTarget';
import type { RawFinding } from '../seoIssuesShared';
import type {
	SchemaCoverageRow,
	SchemaCoveragePage,
	SchemaCoverageSnapshot,
} from './useSchemaCoverage';
import { columns, tableRows } from '../../../services/tableColumns';

interface StructuredDataSectionProps {
	coverage: {
		snapshot: SchemaCoverageSnapshot | null;
		isLoading: boolean;
	};
}

/** Same 5 schema-related scanners IssuesSection.tsx's own "Schema Problems" table reads. */
const SCHEMA_ISSUE_SCANNER_IDS = [
	'schema',
	'structured-data',
	'sitewide-structured-data',
	'organization-schema',
	'author-schema',
];

/** Where a row's click goes. */
const getIssueLink = (page: SchemaCoveragePage, finding: RawFinding): string => {
	if (!page.id) {
		return page.url;
	}
	const editLink = buildEditLink(page.id);
	return getEditorTargetForScanner(finding.scanner_id)
		? `${editLink}&${SEO_ISSUE_QUERY_PARAM}=${encodeURIComponent(finding.scanner_id)}`
		: editLink;
};

const normalizeUrl = (url: string): string => url.replace(/\/+$/, '');

/** Per schema.org @type: only how the row looks. */
const TYPE_ICONS: Record<string, string> = {
	Organization: 'category',
	WebSite: 'web-page-website',
	Product: 'bundle',
	LocalBusiness: 'location',
	BreadcrumbList: 'folder-open',
};
const getTypeIcon = (type: string): string => TYPE_ICONS[type] ?? 'document';

/** Three-tier status per row, computed from the `found_on` and `problems` numbers the table shows. */
type CoverageStatus = 'good' | 'check' | 'problems';

const getRowStatus = (row: SchemaCoverageRow): CoverageStatus => {
	if (0 === row.problems) {
		return 'good';
	}
	const affectedShare = row.found_on > 0 ? row.problems / row.found_on : 1;
	return affectedShare >= 0.5 ? 'problems' : 'check';
};

const STATUS_CONFIG: Record<
	CoverageStatus,
	{ color: string; icon: string; label: string }
> = {
	good: { color: 'green', icon: 'check', label: __('Good', 'vulopilot') },
	check: { color: 'warning', icon: 'alarm', label: __('Check', 'vulopilot') },
	problems: { color: 'red', icon: 'error', label: __('Problems', 'vulopilot') },
};

/** "Structured Data" section of the merged "Schema & Knowledge" tab. */
const StructuredDataSection = ({ coverage }: StructuredDataSectionProps) => {
	const { snapshot, isLoading } = coverage;
	// The real row the side detail panel is showing.
	const [selectedRow, setSelectedRow] = useState<SchemaCoverageRow | null>(
		null
	);

	// Auto-selects the first real row once a snapshot loads, so the detail panel always has something real to show.
	useEffect(() => {
		if (!snapshot) {
			return;
		}
		setSelectedRow((current) => {
			if (
				current &&
				snapshot.coverage.some((row) => row.type === current.type)
			) {
				return (
					snapshot.coverage.find((row) => row.type === current.type) ??
					current
				);
			}
			return snapshot.coverage[0] ?? null;
		});
	}, [snapshot]);

	/** Shared by the row click and the action cell's own "More Details"/"Showing" button. */
	const handleSelectRow = (row: SchemaCoverageRow) => {
		setSelectedRow(row);
		scrollToId('structured-data-detail-panel');
	};

	// Real open schema findings, fetched once - matched to each selected type's own pages below.
	const [schemaFindings, setSchemaFindings] = useState<RawFinding[]>([]);
	useEffect(() => {
		fetchOpenFindingsFor(SCHEMA_ISSUE_SCANNER_IDS)
			.then(setSchemaFindings)
			.catch(() => setSchemaFindings([]));
	}, [snapshot]);

	/** The open schema findings that sit on this type's own pages. */
	const issuesOn = (row: SchemaCoverageRow) =>
		row.pages.flatMap((page) =>
			schemaFindings
				.filter(
					(finding) =>
						finding.object_ref === String(page.id) ||
						normalizeUrl(finding.object_ref) === normalizeUrl(page.url)
				)
				.map((finding) => ({ finding, page }))
		);

	/**
	 * The snapshot's `problems` shares every open schema finding out across the types by how common each is, so a type
	 * could show problems that sit on other pages (WebSite "2 problems" for two posts' author schema). The badge and the
	 * count use the findings really on the type's pages instead - the same list the side panel shows.
	 */
	const withRealProblems = (row: SchemaCoverageRow): SchemaCoverageRow => ({
		...row,
		problems: issuesOn(row).length,
	});

	const selectedIssues = useMemo(
		() => (selectedRow ? issuesOn(selectedRow) : []),
		[selectedRow, schemaFindings]
	);

	const coverageRows = snapshot?.coverage ?? [];

	return (
		<>
			<ColumnComponent grid={8}>
				<TableCard
					title={__('Schema Coverage', 'vulopilot')}
					description={__(
						'The schema types found on a sample of your live pages, and whether each one has problems.',
						'vulopilot'
					)}
					variant="framed"
					showMenu={false}
					headers={columns<SchemaCoverageRow>({
						type: {
							key: 'type',
							label: __('Schema type', 'vulopilot'),
							render: (row) => {
								const status = STATUS_CONFIG[getRowStatus(withRealProblems(row))];

								return (
									<EntityCellComponent
										tile={{ icon: getTypeIcon(row.type) }}
										title={row.type}
										badges={
											<BadgeComponent
												variant="dot"
												color={status.color}
												text={status.label}
											/>
										}
										details={[{ text: row.meaning }]}
									/>
								);
							},
						},
						found_on: {
							label: __('Found on', 'vulopilot'),
							flex: '0 0 6.5rem',
							render: (row) =>
								sprintf(
									/* translators: %d is how many of the real sampled pages carried this schema type. */
									_n('%d page', '%d pages', row.found_on, 'vulopilot'),
									row.found_on
								),
						},
						action: {
							label: __('Action', 'vulopilot'),
							type: 'action',
							align: 'end',
							flex: '0 0 9rem',
							actions: [
								{
									type: 'button',
									label: (row) =>
										row.type === selectedRow?.type
											? __('Showing', 'vulopilot')
											: __('More Details', 'vulopilot'),
									color: (row) =>
										row.type === selectedRow?.type ? 'primary' : 'text-primary',
									// The panel is never closed - clicking the row already showing just keeps it open.
									onClick: handleSelectRow,
								},
							],
						},
					})}
					rows={tableRows(coverageRows)}
					ids={coverageRows.map((row) => row.type)}
					totalRows={coverageRows.length}
					labels={{
						ofTotal: (total: number) =>
							sprintf(
								/* translators: %d: number of schema types. */
								_n('of %d schema type', 'of %d schema types', total, 'vulopilot'),
								total
							),
					}}
					isLoading={isLoading}
					activeRowId={selectedRow?.type}
					// A click anywhere on the row opens the detail panel too, not just its own button.
					onRowClick={(row: Record<string, unknown>) =>
						handleSelectRow(row as unknown as SchemaCoverageRow)
					}
					emptyState={{
						icon: 'coding',
						title: snapshot
							? __('No structured data found', 'vulopilot')
							: __('Not analyzed yet', 'vulopilot'),
						description: snapshot
							? __(
									'None of the sampled pages output structured data (JSON-LD).',
									'vulopilot'
								)
							: __(
									'Run a scan (the “Run scan” button at the top of the page) and this table fills in with what structured data your real pages output.',
									'vulopilot'
								),
					}}
				/>
			</ColumnComponent>

			<ColumnComponent grid={4}>
				<div id="structured-data-detail-panel">
				{selectedRow && (
					<CardComponent
						title={selectedRow.type}
						titleIcon={getTypeIcon(selectedRow.type)}
						desc={selectedRow.meaning}
					>
						<div className="schema-detail-stats">
							<BadgeComponent
								color={STATUS_CONFIG[getRowStatus(withRealProblems(selectedRow))].color}
								icon={STATUS_CONFIG[getRowStatus(withRealProblems(selectedRow))].icon}
								text={STATUS_CONFIG[getRowStatus(withRealProblems(selectedRow))].label}
							/>
							<span className="desc">
								{sprintf(
									/* translators: 1: how many of the real sampled pages carried this schema type, 2: how many of those had a real problem. */
									__('Found on %1$s · %2$s', 'vulopilot'),
									sprintf(
										/* translators: %d: number of pages. */
										_n('%d page', '%d pages', selectedRow.found_on, 'vulopilot'),
										selectedRow.found_on
									),
									sprintf(
										/* translators: %d: number of problems. */
										_n('%d problem', '%d problems', selectedIssues.length, 'vulopilot'),
										selectedIssues.length
									)
								)}
							</span>
						</div>

						<div className="schema-detail-pages-heading">
							{sprintf(
								/* translators: %s is a real schema.org @type, e.g. "Product". */
								__('Pages with %s schema', 'vulopilot'),
								selectedRow.type
							)}
						</div>

						{0 === selectedRow.pages.length ? (
							<div className="desc">
								{__(
									'No individual pages recorded for this type.',
									'vulopilot'
								)}
							</div>
						) : (
							<ListComponent
								className="mini-card report"
								items={selectedRow.pages.map((page: SchemaCoveragePage) => ({
									id: String(page.id),
									title: page.title,
									tags: (
										<div className="schema-view-pages-actions">
											<a href={page.url} target="_blank" rel="noreferrer">
												{__('View', 'vulopilot')}
											</a>
											{page.edit_url && (
												<a
													href={page.edit_url}
													target="_blank"
													rel="noreferrer"
												>
													{__('Edit', 'vulopilot')}
												</a>
											)}
										</div>
									),
								}))}
							/>
						)}

						<div className="schema-detail-pages-heading">
							{__('Schema issues on these pages', 'vulopilot')}
						</div>

						{0 === selectedIssues.length ? (
							<div className="desc">
								{__(
									'No open schema issues on the pages carrying this type.',
									'vulopilot'
								)}
							</div>
						) : (
							<ListComponent
								className="mini-card report"
								items={selectedIssues.map(({ finding, page }) => ({
									id: String(finding.id),
									title: finding.title,
									desc: page.title,
									// Same "click the row → open that page's editor" behaviour as the GEO/AEO issue tables.
									action: () => {
										window.location.href = getIssueLink(page, finding);
									},
									tags: (
										<>
											<BadgeComponent
												color={`badge-${finding.severity}`}
												text={finding.severity}
											/>
											<i className="adminfont-pagination-right-arrow ai-copilot-row-arrow" />
										</>
									),
								}))}
							/>
						)}
					</CardComponent>
				)}
				</div>
			</ColumnComponent>
		</>
	);
};

export default StructuredDataSection;
