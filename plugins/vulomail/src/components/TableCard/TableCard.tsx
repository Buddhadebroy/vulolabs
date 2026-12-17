import type { ComponentProps } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { TableCard as ZyraTableCard } from '@zyra/table';

/** This plugin's wording for every list; anything left out falls back to zyra's English. */
const LABELS: ComponentProps<typeof ZyraTableCard>['labels'] = {
	rowsSelected: (count) =>
		sprintf(
			/* translators: %d: number of selected rows. */
			_n('%d selected', '%d selected', count, 'vulomail'),
			count
		),
	selectAll: __('Select all', 'vulomail'),
	deselectAll: __('Clear selection', 'vulomail'),
	bulkActions: __('Bulk actions', 'vulomail'),
	csv: __('Export CSV', 'vulomail'),
	filter: __('Filter', 'vulomail'),
	reset: __('Clear filters', 'vulomail'),
};

/** zyra's TableCard with this plugin's translated labels; it takes the same props. */
export function TableCard(props: ComponentProps<typeof ZyraTableCard>) {
	return <ZyraTableCard {...props} labels={{ ...LABELS, ...props.labels }} />;
}

export default TableCard;
