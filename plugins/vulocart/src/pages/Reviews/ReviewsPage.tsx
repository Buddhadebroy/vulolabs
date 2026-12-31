/* global vulocartLocalizer */
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import axios from 'axios';
import { getApiLink } from '@zyra/core';
import { ContainerComponent, ColumnComponent, EntityCellComponent, NavigatorHeaderComponent, StarRatingComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';
import { TableRow, QueryProps, CategoryCount } from '@zyra/table';
import { TableCard } from '../../components/TableCard/TableCard';
import { detailsOf, statusBadge } from '../../components/TableCard/cells';
import { downloadCSV } from '../../services/utils';
import { formatWpDate } from '../../services/formatWpDate';
import ConfirmPopup from '../../components/ConfirmPopup/ConfirmPopup';
import { ModuleRequired } from '../../components/EngineScreen/EngineScreen';
import '../Products/products-page.scss';
import './reviews-page.scss';

/** A photo or video the shopper added to their review. */
interface ReviewMediaItem {
	id: number;
	type: 'image' | 'video';
	url: string;
	thumb: string;
}

const STATUS_OPTIONS = [
	{ label: __( 'Pending', 'vulocart' ), value: 'pending' },
	{ label: __( 'Approved', 'vulocart' ), value: 'approved' },
	{ label: __( 'Rejected', 'vulocart' ), value: 'rejected' },
];


const CSV_HEADERS = {
	product_title: { label: __( 'Product', 'vulocart' ) },
	customer_name: { label: __( 'From', 'vulocart' ) },
	customer_email: { label: __( 'Email', 'vulocart' ) },
	rating: { label: __( 'Rating', 'vulocart' ) },
	title: { label: __( 'Title', 'vulocart' ) },
	content: { label: __( 'Review', 'vulocart' ) },
	status: { label: __( 'Status', 'vulocart' ) },
	created_at: { label: __( 'Submitted', 'vulocart' ) },
};

/**
 * The Products menu's "Reviews" admin page - moderation queue for
 * customer reviews (`GET/PATCH/DELETE /reviews`, admin-only;
 * `POST /reviews` - submission - is public, not used from this page).
 * Same `TableCard` + real per-status `categoryCounts` pattern
 * `src/pages/Orders/OrdersList.tsx` already establishes.
 */
function ReviewsQueue() {
	const [ isLoading, setIsLoading ] = useState( false );
	const [ rowIds, setRowIds ] = useState< number[] >( [] );
	const [ rows, setRows ] = useState< TableRow[] >( [] );
	const [ totalRows, setTotalRows ] = useState( 0 );
	const [ categoryCounts, setCategoryCounts ] = useState< CategoryCount[] >( [] );
	const [ lastQuery, setLastQuery ] = useState< QueryProps >( {} );
	const [ deleteIds, setDeleteIds ] = useState< number[] >( [] );
	const [ productOptions, setProductOptions ] = useState< { label: string; value: string }[] >( [] );

	// Options for the Product filter - every product, by title.
	useEffect( () => {
		axios
			.get< { id: number; title: string }[] >( getApiLink( vulocartLocalizer, 'products' ), {
				headers: { 'X-WP-Nonce': vulocartLocalizer.nonce },
				params: { per_page: 100 },
			} )
			.then( ( response ) => setProductOptions( ( response.data || [] ).map( ( product ) => ( { label: product.title, value: String( product.id ) } ) ) ) )
			.catch( () => setProductOptions( [] ) );
	}, [] );

	const doRefreshTableData = ( query: QueryProps ) => {
		setLastQuery( query );
		setIsLoading( true );
		axios
			.get( getApiLink( vulocartLocalizer, 'reviews' ), {
				headers: { 'X-WP-Nonce': vulocartLocalizer.nonce },
				params: {
					page: query.paged || 1,
					per_page: query.per_page || 20,
					status: 'all' === query.categoryFilter || ! query.categoryFilter ? '' : query.categoryFilter,
					product_id: query.filter?.product_id || '',
					search: query.searchValue || '',
				},
			} )
			.then( ( response ) => {
				const items: TableRow[] = response.data || [];

				setRowIds( items.map( ( item ) => Number( item.id ) ) );
				setRows( items );
				setTotalRows( Number( response.headers[ 'x-wp-total' ] ) || 0 );

				setCategoryCounts( [
					{ value: 'all', label: __( 'All', 'vulocart' ), count: Number( response.headers[ 'x-wp-total' ] ) || 0 },
					...STATUS_OPTIONS.map( ( option ) => ( {
						value: option.value,
						label: option.label,
						count: Number( response.headers[ `x-wp-count-${ option.value }` ] ) || 0,
					} ) ),
				] );

				setIsLoading( false );
			} )
			.catch( () => {
				setRows( [] );
				setTotalRows( 0 );
				setIsLoading( false );
			} );
	};

	const moderate = ( id: number, status: string ) => {
		axios
			.patch(
				getApiLink( vulocartLocalizer, `reviews/${ id }` ),
				{ status },
				{ headers: { 'X-WP-Nonce': vulocartLocalizer.nonce } }
			)
			.then( () => doRefreshTableData( lastQuery ) );
	};

	const headersAuth = { 'X-WP-Nonce': vulocartLocalizer.nonce };

	const confirmDelete = () => {
		const ids = deleteIds;
		setDeleteIds( [] );

		Promise.all( ids.map( ( id ) => axios.delete( getApiLink( vulocartLocalizer, `reviews/${ id }` ), { headers: headersAuth } ) ) ).finally( () =>
			doRefreshTableData( lastQuery )
		);
	};

	const handleBulkAction = ( action: string, selectedIds: number[] ) => {
		if ( ! selectedIds.length ) {
			return;
		}

		if ( 'delete' === action ) {
			setDeleteIds( selectedIds );
			return;
		}

		const [ , status ] = action.split( ':' );
		Promise.all(
			selectedIds.map( ( id ) => axios.patch( getApiLink( vulocartLocalizer, `reviews/${ id }` ), { status }, { headers: headersAuth } ) )
		).finally( () => doRefreshTableData( lastQuery ) );
	};

	const downloadSelectedCSV = ( selectedIds: number[] ) =>
		downloadCSV( CSV_HEADERS, rows.filter( ( row ) => selectedIds.includes( Number( row.id ) ) ), `vulocart-reviews-selected-${ new Date().toISOString().slice( 0, 10 ) }.csv` );

	const downloadAllCSV = ( query: QueryProps ) => {
		axios
			.get( getApiLink( vulocartLocalizer, 'reviews' ), {
				headers: headersAuth,
				params: {
					per_page: 1000,
					search: query.searchValue || '',
					status: 'all' === query.categoryFilter || ! query.categoryFilter ? '' : query.categoryFilter,
					product_id: query.filter?.product_id || '',
				},
			} )
			.then( ( response ) => downloadCSV( CSV_HEADERS, response.data || [], `vulocart-reviews-${ new Date().toISOString().slice( 0, 10 ) }.csv` ) );
	};

	const headers = {
		review: {
			label: __( 'Review', 'vulocart' ),
			required: true,
			render: ( row?: TableRow ) => {
				if ( ! row ) {
					return null;
				}

				const rating = Number( row.rating ) || 0;
				const text = ( row.content as string )?.slice( 0, 120 );
				const media = ( row.media as ReviewMediaItem[] | undefined ) ?? [];

				return (
					<>
						<EntityCellComponent
							tile={ { icon: 'star-o' } }
							// A review without a title is named by what it says.
							title={ ( row.title as string ) || text }
							badges={
								<>
									<StarRatingComponent value={ rating } label={ sprintf( /* translators: %d: number of stars, 1 to 5. */ __( '%d out of 5 stars', 'vulocart' ), rating ) } />
									{ statusBadge( String( row.status ), STATUS_OPTIONS.find( ( option ) => option.value === row.status )?.label ?? String( row.status ) ) }
								</>
							}
							separator="dots"
							details={ detailsOf(
								row.title && text,
								<a href={ `admin.php?page=products&action=edit&id=${ row.product_id }` }>{ ( row.product_title as string ) || __( '(deleted product)', 'vulocart' ) }</a>,
								( row.customer_name as string ) || ( row.customer_email as string ) || __( 'Anonymous', 'vulocart' ),
								row.created_at && formatWpDate( row.created_at as string )
							) }
						/>
						{ media.length > 0 && (
							<ul className="vulocart-review-media">
								{ media.map( ( item ) => (
									<li key={ item.id }>
										<a href={ item.url } target="_blank" rel="noopener noreferrer" title={ 'video' === item.type ? __( 'Open video', 'vulocart' ) : __( 'Open photo', 'vulocart' ) }>
											{ 'video' === item.type ? <video src={ `${ item.url }#t=0.1` } preload="metadata" muted /> : <img src={ item.thumb } alt="" /> }
										</a>
									</li>
								) ) }
							</ul>
						) }
					</>
				);
			},
		},
		actions: {
			label: __( 'Actions', 'vulocart' ),
			type: 'action' as const,
			flex: '0 0 14rem',
			actions: [
				{
					label: __( 'Reject', 'vulocart' ),
					type: 'button' as const,
					hidden: ( row: Record< string, unknown > ) => 'rejected' === row.status,
					onClick: ( row: Record< string, unknown > ) => moderate( row.id as number, 'rejected' ),
				},
				{
					label: __( 'Approve', 'vulocart' ),
					type: 'button' as const,
					color: 'primary',
					hidden: ( row: Record< string, unknown > ) => 'approved' === row.status,
					onClick: ( row: Record< string, unknown > ) => moderate( row.id as number, 'approved' ),
				},
				{
					label: __( 'Delete', 'vulocart' ),
					icon: 'delete',
					onClick: ( row: Record< string, unknown > ) => setDeleteIds( [ row.id as number ] ),
				},
			],
		},
	};

	return (
		<ContainerComponent general>
			<ColumnComponent>
				<NavigatorHeaderComponent
					headerIcon="review"
					headerTitle={ __( 'Reviews', 'vulocart' ) }
					headerDescription={ __( 'Approve customer reviews before they show in your store.', 'vulocart' ) }
					// Export in the header, like the Products list; it follows the table's current search and status.
					headerCustomContent={
						// Nothing to export until there are reviews.
						totalRows > 0 ? <ButtonInput buttons={ [ { text: __( 'Export', 'vulocart' ), icon: 'download', color: 'secondary', onClick: () => downloadAllCSV( lastQuery ) } ] } /> : undefined
					}
				/>

				<TableCard
					headers={ headers }
					rows={ rows }
					totalRows={ totalRows }
					isLoading={ isLoading }
					onQueryUpdate={ doRefreshTableData }
					ids={ rowIds }
					categoryCounts={ categoryCounts }
					activeCategory="all"
					search={ { placeholder: __( 'Search reviews…', 'vulocart' ) } }
					emptyMessage={ __( 'No reviews yet', 'vulocart' ) }
					noun={ __( 'reviews', 'vulocart' ) }
					emptyState={ {
						icon: 'star-o',
						title: __( 'No reviews yet', 'vulocart' ),
						description: __( 'When buyers review a product, the review waits here for your approval before it shows in your store.', 'vulocart' ),
					} }
					filters={ [ { key: 'product_id', label: __( 'Product', 'vulocart' ), type: 'select', size: 4, options: productOptions } ] }
					bulkActions={ [
						...STATUS_OPTIONS.filter( ( option ) => 'pending' !== option.value ).map( ( option ) => ( {
							label: __( 'Mark as', 'vulocart' ) + ' ' + option.label.toLowerCase(),
							value: `status:${ option.value }`,
						} ) ),
						{ label: __( 'Delete', 'vulocart' ), value: 'delete' },
					] }
					onBulkActionApply={ ( action: string, selectedIds: number[] ) => handleBulkAction( action, selectedIds ) }
					onSelectCsvDownloadApply={ downloadSelectedCSV }
				/>
			</ColumnComponent>

			<ConfirmPopup
				open={ deleteIds.length > 0 }
				title={ __( 'Delete review', 'vulocart' ) }
				message={ __( 'Delete the selected review(s)? This cannot be undone.', 'vulocart' ) }
				onConfirm={ confirmDelete }
				onCancel={ () => setDeleteIds( [] ) }
			/>
		</ContainerComponent>
	);
}

/** The Reviews screen. The routes only exist while the Product Reviews module is on, so with it off this says so. */
export function ReviewsPage() {
	if ( ! vulocartLocalizer.active_modules.includes( 'product-reviews' ) ) {
		return (
			<ModuleRequired
				view={ {
					title: __( 'Reviews', 'vulocart' ),
					description: __( 'Customer reviews on your products - approve, reject or delete them. Your stored reviews are kept while the module is off.', 'vulocart' ),
					icon: 'review',
					module: 'product-reviews',
					pro: false,
				} }
			/>
		);
	}

	return <ReviewsQueue />;
}

export default ReviewsPage;
