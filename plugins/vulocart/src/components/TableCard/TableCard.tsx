import { useMemo } from '@wordpress/element';
import type { ComponentProps } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { TableCard as ZyraTableCard, type TableLabels } from '@zyra/table';
import { ButtonInput } from '@zyra/components';
import { RowActions, type RowAction } from './RowActions';
import './table-card.scss';

type ZyraProps = ComponentProps< typeof ZyraTableCard >;
type RowId = number;

/** `group`: shown with the others of its group in one menu named after it ("Payment"), with `label` as the item. */
type BulkAction = NonNullable< ZyraProps[ 'bulkActions' ] >[ number ] & { group?: string };

/** A button in an empty state: a link when it has `href`, otherwise it runs `onClick`. */
export type EmptyAction = { label: string; href?: string; onClick?: () => void; primary?: boolean; icon?: string };

/** What a list shows when it has nothing at all yet (not when a search or filter hides everything). */
export type EmptyState = {
	/** Left out: the list's `emptyMessage`. */
	title?: string;
	description?: string;
	icon?: string;
	/** `success` when an empty list is good news. */
	tone?: 'neutral' | 'success';
	actions?: EmptyAction[];
};

/** Wording for every list: short, sentence case, translatable. */
const LABELS: TableLabels = {
	rowsSelected: ( count ) => sprintf( /* translators: %d: number of selected rows. */ _n( '%d selected', '%d selected', count, 'vulocart' ), count ),
	selectAll: __( 'Select all', 'vulocart' ),
	deselectAll: __( 'Clear selection', 'vulocart' ),
	bulkActions: __( 'Bulk actions', 'vulocart' ),
	csv: __( 'Export CSV', 'vulocart' ),
	filter: __( 'Filter', 'vulocart' ),
	reset: __( 'Clear filters', 'vulocart' ),
	previousPage: __( 'Previous page', 'vulocart' ),
	nextPage: __( 'Next page', 'vulocart' ),
	manageDisplay: __( 'Columns', 'vulocart' ),
	rowsPerPage: __( 'Rows per page', 'vulocart' ),
	search: __( 'Search', 'vulocart' ),
	clearAll: __( 'Clear all', 'vulocart' ),
	clear: __( 'Clear', 'vulocart' ),
	removeFilter: ( filter ) => sprintf( /* translators: %s: filter name. */ __( 'Remove the %s filter', 'vulocart' ), filter ),
	findOption: ( filter ) => sprintf( /* translators: %s: filter name, e.g. "Category". */ __( 'Search %s…', 'vulocart' ), filter ),
	noOptions: __( 'No matches', 'vulocart' ),
	appliesAsYouTick: __( 'Applies as you tick', 'vulocart' ),
	matchSuffix: ( total ) => ( undefined === total ? __( 'match', 'vulocart' ) : sprintf( /* translators: %d: rows before filtering; follows a bold count, as in "4 of 48 match". */ __( 'of %d match', 'vulocart' ), total ) ),
	showColumns: __( 'Show columns', 'vulocart' ),
	alwaysShown: ( names ) => sprintf( /* translators: %s: column names. */ __( '%s always show', 'vulocart' ), names ),
	resetColumns: __( 'Reset', 'vulocart' ),
	more: __( 'More', 'vulocart' ),
	noMatches: __( 'Nothing matches', 'vulocart' ),
	noMatchesHint: __( 'Try another search, or remove a filter.', 'vulocart' ),
	clearSearch: __( 'Clear search', 'vulocart' ),
};

/**
 * Every `type: 'action'` column is drawn by RowActions (icons first, worded buttons last; up to four icon actions inline, more than four: two plus a
 * "more" menu). zyra calls a column's `render` before its action branch, and the column keeps `type: 'action'`, so the
 * cell keeps its `action` class and styles.
 */
const withRowActions = ( headers: ZyraProps[ 'headers' ] ): ZyraProps[ 'headers' ] =>
	Object.fromEntries(
		Object.entries( headers ?? {} ).map( ( [ key, header ] ) => {
			const column = header as { type?: string; actions?: RowAction[]; render?: unknown };

			return [
				key,
				'action' === column.type && Array.isArray( column.actions ) && ! column.render
					? { ...( header as object ), render: ( row: Record< string, unknown > ) => <RowActions row={ row } actions={ column.actions as RowAction[] } /> }
					: header,
			];
		} )
	) as ZyraProps[ 'headers' ];

/** Actions of one `group` become one menu on the bulk bar. zyra reports a menu's choice as `<menu value>:<choice>`. */
const GROUP_PREFIX = /^group-\d+:/;

const withGroups = ( actions: BulkAction[] ): ZyraProps[ 'bulkActions' ] => {
	const groups = [ ...new Set( actions.flatMap( ( action ) => ( action.group ? [ action.group ] : [] ) ) ) ];

	return [
		...actions.filter( ( action ) => ! action.group ),
		...groups.map( ( group, index ) => ( {
			label: group,
			value: `group-${ index }`,
			options: actions.filter( ( action ) => group === action.group ).map( ( { label, value } ) => ( { label, value } ) ),
		} ) ),
	];
};

/** What the rows are called: "1–20 of 48 products" under them, and in the bar above them "All 10 products on this page are selected. Select all 48 products". */
const nounLabels = ( noun: string ): TableLabels => ( {
	ofTotal: ( total ) => sprintf( /* translators: 1: number of rows, 2: what the list holds, plural, e.g. "products"; follows "1–20". */ __( 'of %1$d %2$s', 'vulocart' ), total, noun ),
	pageSelected: ( count ) =>
		sprintf( /* translators: 1: number of rows, 2: what the list holds, plural, e.g. "products". */ __( 'All %1$d %2$s on this page are selected.', 'vulocart' ), count, noun ),
	selectAllMatching: ( total ) => sprintf( /* translators: 1: number of rows, 2: what the list holds, plural, e.g. "products". */ __( 'Select all %1$d %2$s', 'vulocart' ), total, noun ),
	allMatchingSelected: ( total ) =>
		1 === total
			? __( '1 selected.', 'vulocart' )
			: sprintf( /* translators: 1: number of rows, 2: what the list holds, plural, e.g. "products". */ __( 'All %1$d %2$s are selected.', 'vulocart' ), total, noun ),
	showAll: ( total ) =>
		undefined === total || total < 2
			? sprintf( /* translators: %s: what the list holds, plural, e.g. "products". */ __( 'Show all %s', 'vulocart' ), noun )
			: sprintf( /* translators: 1: number of rows, 2: what the list holds, plural, e.g. "products". */ __( 'Show all %1$d %2$s', 'vulocart' ), total, noun ),
} );

/** The first-run panel's buttons. */
function EmptyButtons( { actions }: { actions: EmptyAction[] } ) {
	return (
		<div className="table-empty-buttons">
			{ actions.map( ( action ) => {
				const className = `table-empty-button${ action.primary ? ' is-primary' : '' }`;
				const content = (
					<>
						{ action.icon && <i className={ `adminfont-${ action.icon }` } aria-hidden="true" /> }
						{ action.label }
					</>
				);

				return action.href ? (
					<a key={ action.label } className={ className } href={ action.href }>
						{ content }
					</a>
				) : (
					<ButtonInput
						color="none" key={ action.label } className={ className } onClick={ action.onClick }
						text={ content }
					/>
				);
			} ) }
		</div>
	);
}

/**
 * zyra's TableCard with VuloCart's wording. Use it everywhere a list would use `TableCard` from '@zyra/table'; it takes
 * the same props. Search, filter pills, the bulk bar and the "no matches" state are zyra's own, the same as in every
 * other plugin.
 */
export function TableCard( {
	labels,
	headers,
	emptyMessage,
	emptyState,
	noun,
	bulkActions = [],
	onBulkActionApply,
	...props
}: Omit< ZyraProps, 'emptyState' | 'bulkActions' > & {
	/** The first-run panel, for a list that has nothing at all yet. */
	emptyState?: EmptyState;
	/** What the rows are, plural and lower case ("products"), for "No products match". */
	noun?: string;
	bulkActions?: BulkAction[];
} ) {
	const columns = useMemo( () => withRowActions( headers ), [ headers ] );
	// A list that only words its empty state still gets the panel.
	const empty: EmptyState | undefined = emptyState ?? ( emptyMessage ? { title: emptyMessage } : undefined );

	return (
		<div className="list-table-card">
			<ZyraTableCard
				{ ...props }
				headers={ columns }
				labels={ {
					...LABELS,
					...( noun ? { noMatches: sprintf( /* translators: %s: what the list holds, plural, e.g. "products". */ __( 'No %s match', 'vulocart' ), noun ) } : {} ),
					...nounLabels( noun ?? __( 'items', 'vulocart' ) ),
					...labels,
				} }
				bulkActions={ withGroups( bulkActions ) }
				onBulkActionApply={ ( action: string, ids: RowId[] ) => onBulkActionApply?.( action.replace( GROUP_PREFIX, '' ), ids ) }
				emptyMessage={ emptyMessage }
				emptyState={
					empty && {
						icon: empty.icon,
						tone: empty.tone,
						title: empty.title ?? emptyMessage,
						description: empty.description,
						action: empty.actions?.length ? <EmptyButtons actions={ empty.actions } /> : undefined,
					}
				}
			/>
		</div>
	);
}

export default TableCard;
