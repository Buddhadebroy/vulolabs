/* global vulopilotAppLocalizer */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, ListComponent } from '@zyra/components';
import { useApiList } from '../../services/useApiList';
import { formatWpDate } from '../../services/formatWpDate';
import type { HistoryRow } from '../../services/historyTypes';

const LOOK: Record<HistoryRow['category'], { icon: string; label: string }> = {
	scan: { icon: 'scan', label: __('Scan', 'vulopilot') },
	change: { icon: 'edit', label: __('Change', 'vulopilot') },
	conversation: { icon: 'ai', label: __('AI', 'vulopilot') },
};

/** "What changed": the newest rows of `GET /history`, the same feed Reports → History shows, one line each. */
const ActivityFeed: React.FC = () => {
	const { data, isLoading } = useApiList<HistoryRow>('history', { per_page: 5 });
	const historyUrl = (id?: HistoryRow['id']) =>
		`${vulopilotAppLocalizer.admin_url}#&tab=reports&subtab=history${id === undefined ? '' : `&vulopilot_history_id=${id}`}`;

	return (
		<CardComponent
			title={__('What changed', 'vulopilot')}
			desc={__('Scans, fixes and AI actions, newest first.', 'vulopilot')}
			link={{ label: __('History', 'vulopilot'), href: historyUrl() }}
		>
			{!isLoading && 0 === data.length && (
				<p className="rail-note">{__('Nothing yet. Scans, fixes and AI actions show up here as they happen.', 'vulopilot')}</p>
			)}

			{(isLoading || data.length > 0) && (
				<ListComponent
					variant="activity"
					layout="feed"
					loading={isLoading}
					items={data.map((row) => {
						const look = LOOK[row.category] ?? LOOK.scan;

						return {
							id: String(row.id),
							icon: look.icon,
							title: row.message,
							desc: look.label,
							timestamp: formatWpDate(row.created_at),
							href: historyUrl(row.id),
						};
					})}
				/>
			)}
		</CardComponent>
	);
};

export default ActivityFeed;
