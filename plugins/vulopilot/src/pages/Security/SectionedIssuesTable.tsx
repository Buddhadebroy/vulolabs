/* global vulopilotAppLocalizer */
import { useEffect, useMemo, useState } from 'react';
import { __ } from '@wordpress/i18n';
import { getApiLink, getApiResponse } from '@zyra/core';
import type { FindingGroup } from '../../components/Issues/issuesTypes';
import IssuesList from '../AIAssistant/IssuesList';
import type { IssueActionEvent } from '../AIAssistant/IssuesList';
import type { FindingsSection } from './SectionedFindingsTab';
import '../AIAssistant/copilot.scss';

const nonceHeaders = { headers: { 'X-WP-Nonce': vulopilotAppLocalizer.nonce } };

/** Worst-severity-first, ties broken by real affected count. */
const SEVERITY_RANK: Record<FindingGroup['severity'], number> = {
	critical: 0,
	high: 1,
	medium: 2,
	low: 3,
	info: 4,
};

/** A section's key, or `all`. */
export type SectionedIssuesTab = string;

interface SectionedIssuesTableProps {
	/** DOM anchor id for the whole section. */
	id: string;
	/** Section title, e.g. "Accessibility issues". */
	title: string;
	/** One tab per section, holding the issues its scanners found. */
	sections: FindingsSection[];
	activeTab: SectionedIssuesTab;
	// eslint-disable-next-line no-unused-vars
	onTabChange: (tab: SectionedIssuesTab) => void;
}

/** The issue list every page uses (IssuesList), for a page that names its sections and leaves the fetching to this. */
const SectionedIssuesTable = ({ id, title, sections, activeTab, onTabChange }: SectionedIssuesTableProps) => {
	const [openGroups, setOpenGroups] = useState<FindingGroup[]>([]);
	// Fixed issues whose fix can still be undone, so they stay listed after a reload.
	const [fixedGroups, setFixedGroups] = useState<FindingGroup[]>([]);
	// Groups fixed this session: kept listed as Fixed after the refetch drops them.
	const [keptGroups, setKeptGroups] = useState<FindingGroup[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [refetchSignal, setRefetchSignal] = useState(0);

	const scannerIds = sections.flatMap((section) => section.scannerIds);

	useEffect(() => {
		let cancelled = false;

		Promise.all([
			getApiResponse<{ data?: FindingGroup[] }>(
				`${getApiLink(vulopilotAppLocalizer, 'findings/groups')}?per_page=200&scanner_id=${scannerIds.join(',')}`,
				nonceHeaders
			),
			// Skip this route when the feature isn't unlocked, instead of a guaranteed 404.
			vulopilotAppLocalizer.is_data_populated
				? getApiResponse<{ data?: FindingGroup[] }>(
						getApiLink(vulopilotAppLocalizer, 'findings/fixed-groups'),
						nonceHeaders
				  ).catch(() => null)
				: Promise.resolve(null),
		])
			.then(([open, fixed]) => {
				if (cancelled) {
					return;
				}

				setOpenGroups(open?.data ?? []);
				setFixedGroups((fixed?.data ?? []).filter((group) => scannerIds.includes(group.scanner_id)));
			})
			.finally(() => !cancelled && setIsLoading(false));

		return () => {
			cancelled = true;
		};
	}, [refetchSignal]);

	useEffect(() => setKeptGroups([]), [activeTab]);

	const groups = useMemo(() => {
		const listed = new Set(openGroups.map((group) => group.scanner_id));
		const fixed = [...fixedGroups, ...keptGroups].filter((group) => {
			const isNew = !listed.has(group.scanner_id);
			listed.add(group.scanner_id);

			return isNew;
		});

		return [...openGroups, ...fixed].sort(
			(a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.count - a.count
		);
	}, [openGroups, fixedGroups, keptGroups]);

	const handleChanged = (event?: IssueActionEvent) => {
		// A fix keeps the group listed as Fixed; an undo drops that marker so it shows as open again.
		if (event) {
			setKeptGroups((current) => {
				const others = current.filter((group) => group.scanner_id !== event.group.scanner_id);

				return event.fixed ? [...others, { ...event.group, fixed: true }] : others;
			});
		}

		setRefetchSignal((n) => n + 1);
	};

	return (
		<IssuesList
			id={id}
			title={title}
			description={__('Worst first. Pick one to see what it means and how to fix it.', 'vulopilot')}
			scope={{
				areas: sections.map((section) => ({
					id: section.key,
					label: section.title,
					scannerIds: section.scannerIds,
				})),
				groups,
				isLoading,
				onChanged: handleChanged,
				area: activeTab,
				onAreaChange: onTabChange,
			}}
		/>
	);
};

export default SectionedIssuesTable;
