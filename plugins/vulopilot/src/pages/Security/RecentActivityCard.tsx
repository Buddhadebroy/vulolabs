/* global vulopilotAppLocalizer */
import { __, _n, sprintf } from '@wordpress/i18n';
import { CardComponent, ListComponent } from '@zyra/components';
import { useApiList } from '../../services/useApiList';
import { dayLabel, rowTime, rowTitle, toHistoryRow } from '../../services/historyTypes';

interface ActivityLogRow {
	id: number;
	message: string;
	created_at: string;
	event_type: string;
}

const EVENT_TYPES = ['scan.completed.security', 'security.alert', 'security.new_user'].join(',');

/** Event types Reports → History lists, so a row can open there. */
const IN_HISTORY = ['scan.completed', 'scan.completed.security'];

/** "Found 2 issues" / "Nothing found" for a scan row; the message itself for anything else. */
const outcome = (row: ActivityLogRow): string => {
	const found = /with (\d+) finding/.exec(row.message);

	if (!found) {
		return row.message;
	}

	const count = Number(found[1]);

	return count
		? sprintf(
				/* translators: %d: number of findings. */
				_n('Found %d issue', 'Found %d issues', count, 'vulopilot'),
				count
		  )
		: __('Nothing found', 'vulopilot');
};

/** The latest security events (`GET /activity-logs`): checks that ran and alerts, newest first. */
const RecentActivityCard = () => {
	const { data, isLoading } = useApiList<ActivityLogRow>('activity-logs', {
		event_type: EVENT_TYPES,
		per_page: 6,
	});
	const historyUrl = (id?: number) =>
		`${vulopilotAppLocalizer.admin_url}#&tab=reports&subtab=history${id === undefined ? '' : `&vulopilot_history_id=${id}`}`;

	return (
		<CardComponent
			id="security-recent-activity-card"
			title={__('Recent activity', 'vulopilot')}
			desc={__('Security checks and alerts, newest first.', 'vulopilot')}
			link={{ label: __('History', 'vulopilot'), href: historyUrl() }}
		>
			{!isLoading && 0 === data.length && (
				<p className="rail-note">{__('Nothing yet. Security checks and alerts show up here as they happen.', 'vulopilot')}</p>
			)}

			{(isLoading || data.length > 0) && (
				<ListComponent
					variant="activity"
					layout="feed"
					loading={isLoading}
					items={data.map((row) => {
						const isScan = row.event_type.startsWith('scan.');

						return {
							id: String(row.id),
							icon: isScan ? 'scan' : 'security',
							title: isScan ? rowTitle(toHistoryRow(row)) : row.message,
							desc: isScan ? outcome(row) : undefined,
							timestamp: `${dayLabel(row.created_at)}, ${rowTime(row.created_at)}`,
							href: historyUrl(IN_HISTORY.includes(row.event_type) ? row.id : undefined),
						};
					})}
				/>
			)}
		</CardComponent>
	);
};

export default RecentActivityCard;
