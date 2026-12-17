import type { ComponentProps } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { TableCard as ZyraTableCard } from '@zyra/table';

/** This plugin's wording for every list; anything left out falls back to zyra's English. */
const LABELS: ComponentProps<typeof ZyraTableCard>['labels'] = {
	rowsSelected: (count) =>
		sprintf(
			/* translators: %d: number of selected rows. */
			_n('%d selected', '%d selected', count, 'vuloform'),
			count
		),
	selectAll: __('Select all', 'vuloform'),
	deselectAll: __('Clear selection', 'vuloform'),
	bulkActions: __('Bulk actions', 'vuloform'),
	csv: __('Export CSV', 'vuloform'),
	filter: __('Filter', 'vuloform'),
	reset: __('Clear filters', 'vuloform'),
};

/** zyra's TableCard with this plugin's translated labels; it takes the same props. */
export function TableCard(props: ComponentProps<typeof ZyraTableCard>) {
	return <ZyraTableCard {...props} labels={{ ...LABELS, ...props.labels }} />;
}

export default TableCard;
