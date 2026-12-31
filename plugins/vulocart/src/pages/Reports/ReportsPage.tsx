/* global vulocartLocalizer */
import { useEffect, useMemo, useState } from '@wordpress/element';
import { applyFilters } from '@wordpress/hooks';
import { __, _n, sprintf } from '@wordpress/i18n';
import axios from 'axios';
import { getApiLink } from '@zyra/core';
import { CardComponent, ContainerComponent, ColumnComponent, EntityCellComponent, NavigatorHeaderComponent, TabsComponent } from '@zyra/components';
import { SelectInput, ButtonInput } from '@zyra/inputs';
import { PlainTable } from '@zyra/table';
import { detailsOf } from '../../components/TableCard/cells';
import { downloadCsv } from '../../components/ResourceList/ListKit';
import type { ReactNode } from 'react';
import { DatesMenu, rangeText, type Range } from './DatesMenu';
import { actionsFor, daysLeft, effectsOf, quietText, verdictOf } from './insights';
import { SalesChart } from './SalesChart';
import { addDays, change, daysIn, money, parse, percent, periodLabel, share, shortDate, ymd, type Interval, type Point, type ProductRow, type Report, type Totals } from './report';
import './reports.scss';

/** A report another plugin adds beside Sales, through the `vulocart_reports_views` filter. */
export interface ReportView {
	id: string;
	label: string;
	description: string;
	render: () => ReactNode;
}

/** How many products show before "Show all". */
const PRODUCTS_SHOWN = 6;

/** A payment method id as a name; orders placed without one (manual orders) say so. */
const methodName = ( method: string ) => {
	const names: Record< string, string > = {
		stripe: 'Stripe',
		paypal: 'PayPal',
		cod: __( 'Cash on delivery', 'vulocart' ),
		bank_transfer: __( 'Bank transfer', 'vulocart' ),
		cheque: __( 'Cheque', 'vulocart' ),
	};

	if ( ! method ) {
		return __( 'Not recorded', 'vulocart' );
	}

	return names[ method ] ?? method.replace( /[_-]+/g, ' ' ).replace( /^\w/, ( letter ) => letter.toUpperCase() );
};

/** Changes up to this many percent are the usual ups and downs, so they get no colour. */
const USUAL = 5;

/** A change in percent, green or red once it is more than the usual. */
function Change( { now, before }: { now: number; before: number } ) {
	const value = change( now, before );

	if ( null === value ) {
		return <span className="is-up">{ __( 'New', 'vulocart' ) }</span>;
	}

	return <span className={ value > USUAL ? 'is-up' : value < -USUAL ? 'is-down' : '' }>{ percent( value ) }</span>;
}

/** One key figure: what it was before, and what the change did to net sales (`whole` marks net sales itself). */
function Figure( { label, value, before, effect, whole = false, currency }: { label: string; value: string; before: ReactNode; effect?: number; whole?: boolean; currency: string } ) {
	const amount = money( Math.abs( effect ?? 0 ), currency, 'whole' );
	const more = ( effect ?? 0 ) > 0;

	return (
		<div className="vcr-kpi">
			<span className="vcr-kpi-label">{ label }</span>
			<strong className="vcr-kpi-value vcr-num">{ value }</strong>
			{ before && <span className="vcr-kpi-note">{ before }</span> }
			{ undefined !== effect && Math.abs( effect ) >= 0.5 && (
				<span className={ `vcr-kpi-effect ${ more ? 'is-up' : 'is-down' }` }>
					{ whole
						? `${ more ? '+' : '−' }${ amount }`
						: sprintf( more ? /* translators: %s: amount. */ __( 'added %s', 'vulocart' ) : /* translators: %s: amount. */ __( 'cost you %s', 'vulocart' ), amount ) }
				</span>
			) }
		</div>
	);
}

/** The figures in one line, what each did to net sales, and the days behind them. */
function Overview( { report, onInterval }: { report: Report; onInterval: ( interval: Interval ) => void } ) { // eslint-disable-line no-unused-vars -- a parameter name in a type.
	const { totals, currency } = report;
	const before = report.previous.totals;
	const compared = before.orders > 0;
	const effects = effectsOf( report );
	const verdict = verdictOf( report );
	const was = ( value: string ) => ( compared ? sprintf( /* translators: %s: the figure in the period before. */ __( 'was %s', 'vulocart' ), value ) : null );

	return (
		<CardComponent>
			<div className="vcr-verdict">
				<div>
					<h2 className={ verdict.tone ? `is-${ verdict.tone }` : undefined }>{ verdict.title }</h2>
					<p>{ verdict.reason }</p>
				</div>
				{ compared && <span className="vcr-against">{ sprintf( /* translators: %s: dates, such as "Oct 26 – Nov 24". */ __( 'Compared with %s', 'vulocart' ), rangeText( report.previous ) ) }</span> }
			</div>
			<div className="vcr-kpis">
				<Figure label={ __( 'Net sales', 'vulocart' ) } value={ money( totals.net, currency, 'whole' ) } currency={ currency } before={ was( money( before.net, currency, 'whole' ) ) } effect={ effects ? totals.net - before.net : undefined } whole />
				<Figure label={ __( 'Orders', 'vulocart' ) } value={ String( totals.orders ) } currency={ currency } before={ was( String( before.orders ) ) } effect={ effects?.orders } />
				<Figure label={ __( 'Average order', 'vulocart' ) } value={ money( totals.average_order, currency, 'whole' ) } currency={ currency } before={ was( money( before.average_order, currency, 'whole' ) ) } effect={ effects?.average } />
				<Figure label={ __( 'Refunds', 'vulocart' ) } value={ money( totals.refunds, currency, 'whole' ) } currency={ currency } before={ was( money( before.refunds, currency, 'whole' ) ) } effect={ effects?.refunds } />
			</div>
			<div className="vcr-chart-head">
				<span className="vcr-key">
					<i />
					{ __( 'Net sales', 'vulocart' ) }
				</span>
				{ compared && (
					<span className="vcr-key is-before">
						<i />
						{ __( 'The period before', 'vulocart' ) }
					</span>
				) }
				<label>
					<span>{ __( 'Show by', 'vulocart' ) }</span>
					<SelectInput
						type="single-select"
						value={ report.interval }
						options={ [
							{ value: 'day', label: __( 'Day', 'vulocart' ) },
							{ value: 'week', label: __( 'Week', 'vulocart' ) },
							{ value: 'month', label: __( 'Month', 'vulocart' ) },
						] }
						onChange={ ( value ) => onInterval( String( value ) as Interval ) }
					/>
				</label>
			</div>
			<SalesChart series={ report.series } interval={ report.interval } currency={ currency } compared={ compared } />
		</CardComponent>
	);
}

/** What the figures ask a decision about, each with the place to act on it. */
function Actions( { report }: { report: Report } ) {
	const actions = useMemo( () => actionsFor( report ), [ report ] );

	return (
		<CardComponent title={ __( 'Worth acting on', 'vulocart' ) }>
			{ actions.length ? (
				<ul className="vcr-actions">
					{ actions.map( ( action ) => (
						<li key={ action.key }>
							<i className={ `vcr-dot ${ action.tone }` } aria-hidden="true" />
							<div>
								<strong>{ action.title }</strong>
								<p>{ action.detail }</p>
								<a href={ action.href } aria-label={ `${ action.link }: ${ action.title }` }>{ action.link }</a>
							</div>
						</li>
					) ) }
				</ul>
			) : <p className="vcr-none">{ quietText( report ) }</p> }
		</CardComponent>
	);
}

/** What sold, whether it sells more or less than before, and how long the stock lasts. */
function Products( { report }: { report: Report } ) {
	const [ all, setAll ] = useState( false );
	const { products, currency } = report;
	// Stock is today's, so it says something only next to dates that end today.
	const showStock = report.to === report.today && products.some( ( { stock } ) => null !== stock );
	const compared = report.previous.totals.orders > 0;

	const stockCell = ( product: ProductRow ) => {
		const days = daysLeft( product, report );

		if ( null === product.stock ) {
			return <span className="vcr-muted">{ __( 'No limit', 'vulocart' ) }</span>;
		}

		if ( 0 === product.stock ) {
			return <span className="is-down">{ __( 'Sold out', 'vulocart' ) }</span>;
		}

		return null !== days && days <= 14
			? <span className="is-low">{ sprintf( /* translators: 1: units left, 2: days they last. */ __( '%1$d · ~%2$d days', 'vulocart' ), product.stock, Math.max( 1, days ) ) }</span>
			: product.stock;
	};

	const changeOf = ( product: ProductRow ) => {
		const badge = <Change now={ product.sales } before={ product.previous_sales } />;

		// A product that did not sell before is "New": there is nothing to compare it with.
		return null === change( product.sales, product.previous_sales ) ? badge : <span>{ badge } { __( 'on the last period', 'vulocart' ) }</span>;
	};

	return (
		<CardComponent
			title={ __( 'Products', 'vulocart' ) }
			action={ products.length > PRODUCTS_SHOWN ? (
				<ButtonInput
					wrapperClass="is-inline"
					buttons={ [ {
						text: all ? __( 'Show fewer', 'vulocart' ) : sprintf( /* translators: %d: number of products. */ __( 'Show all %d', 'vulocart' ), products.length ),
						color: 'text-primary',
						onClick: () => setAll( ! all ),
					} ] }
				/>
			) : undefined }
		>
			<PlainTable
				rows={ products.slice( 0, all ? undefined : PRODUCTS_SHOWN ) }
				rowKey={ ( product ) => product.product_id }
				columns={ [
					{
						key: 'product',
						label: __( 'Product', 'vulocart' ),
						render: ( product ) => (
							<EntityCellComponent
								tile={ { icon: 'single-product' } }
								title={ product.title }
								href={ `admin.php?page=products&action=edit&id=${ product.product_id }` }
								details={ detailsOf( sprintf( /* translators: %d: number of units. */ __( '%d sold', 'vulocart' ), product.quantity ) ) }
							/>
						),
					},
					{
						key: 'sales',
						label: __( 'Sales', 'vulocart' ),
						align: 'end' as const,
						noWrap: true,
						render: ( product ) => <EntityCellComponent title={ money( product.sales, currency ) } details={ compared ? detailsOf( changeOf( product ) ) : [] } />,
					},
					...( showStock ? [ { key: 'stock', label: __( 'In stock', 'vulocart' ), width: '8rem', noWrap: true, render: stockCell } ] : [] ),
				] }
			/>
		</CardComponent>
	);
}

/** Do buyers come back, and what do they bring? */
function Customers( { report }: { report: Report } ) {
	const { buyers, returning, returning_share: brought } = report.customers;

	if ( ! buyers ) {
		return null;
	}

	return (
		<CardComponent title={ __( 'Returning customers', 'vulocart' ) }>
			<div className="vcr-returning">
				<strong className="vcr-num">{ `${ share( returning, buyers ) }%` }</strong>
				<p>
					{ returning
						? sprintf( /* translators: 1: returning customers, 2: all customers, 3: percentage. */ __( '%1$d of %2$d customers had bought before. They brought %3$d%% of product sales.', 'vulocart' ), returning, buyers, brought )
						: sprintf( /* translators: %d: number of customers. */ _n( '%d customer, on a first order.', '%d customers, all on their first order.', buyers, 'vulocart' ), buyers ) }
				</p>
				<span className="vcr-meter" aria-hidden="true">
					<i style={ { width: `${ share( returning, buyers ) }%` } } />
				</span>
			</div>
		</CardComponent>
	);
}

/** From what the products sold for to net sales. */
function NetSales( { report }: { report: Report } ) {
	const { totals, currency } = report;
	const lines: { label: string; amount: number }[] = [
		{ label: __( 'Discounts', 'vulocart' ), amount: -totals.discounts },
		{ label: __( 'Shipping', 'vulocart' ), amount: totals.shipping },
		{ label: __( 'Tax', 'vulocart' ), amount: totals.tax },
		{ label: __( 'Refunds', 'vulocart' ), amount: -totals.refunds },
	];

	return (
		<CardComponent title={ __( 'How net sales add up', 'vulocart' ) }>
			<dl className="vcr-summary">
				<div><dt>{ __( 'Product sales', 'vulocart' ) }</dt><dd className="vcr-num">{ money( totals.gross, currency ) }</dd></div>
				{ lines.filter( ( { amount } ) => amount ).map( ( { label, amount } ) => (
					<div key={ label }><dt>{ label }</dt><dd className="vcr-num">{ `${ amount < 0 ? '−' : '+' }${ money( Math.abs( amount ), currency ) }` }</dd></div>
				) ) }
				<div className="is-total"><dt>{ __( 'Net sales', 'vulocart' ) }</dt><dd className="vcr-num">{ money( totals.net, currency ) }</dd></div>
			</dl>
		</CardComponent>
	);
}

/** "14 orders", as the small line of a coupon, a payment method or a period. */
const ordersText = ( orders: number ) => sprintf( /* translators: %d: number of orders. */ _n( '%d order', '%d orders', orders, 'vulocart' ), orders );

/** Which codes were used, and what sold with them for the discount given. */
function Coupons( { report }: { report: Report } ) {
	const { coupons, currency } = report;

	return (
		<CardComponent title={ __( 'Coupons', 'vulocart' ) }>
			<PlainTable
				rows={ coupons }
				rowKey={ ( row ) => row.code }
				columns={ [
					{
						key: 'code',
						label: __( 'Coupon', 'vulocart' ),
						render: ( row ) => <EntityCellComponent tile={ { icon: 'coupon' } } title={ row.code } details={ detailsOf( ordersText( row.orders ) ) } />,
					},
					{ key: 'sales', label: __( 'Sold with it', 'vulocart' ), align: 'end', noWrap: true, isPrimary: true, render: ( row ) => money( row.sales, currency ) },
					{
						key: 'discount',
						label: __( 'Discount', 'vulocart' ),
						align: 'end',
						noWrap: true,
						isPrimary: true,
						render: ( row ) => <>{ money( row.discount, currency ) } <span className="vcr-muted">{ `${ share( row.discount, row.sales ) }%` }</span></>,
					},
				] }
			/>
		</CardComponent>
	);
}

/** How customers paid, as a share of all sales. */
function Payments( { report }: { report: Report } ) {
	const { payment_methods: methods, totals, currency } = report;

	return (
		<CardComponent title={ __( 'Payment methods', 'vulocart' ) }>
			<PlainTable
				rows={ methods }
				rowKey={ ( row ) => row.method }
				columns={ [
					{
						key: 'method',
						label: __( 'Payment method', 'vulocart' ),
						render: ( row ) => <EntityCellComponent tile={ { icon: 'credit-card' } } title={ methodName( row.method ) } details={ detailsOf( ordersText( row.orders ) ) } />,
					},
					{ key: 'sales', label: __( 'Sales', 'vulocart' ), align: 'end', noWrap: true, isPrimary: true, render: ( row ) => money( row.total, currency ) },
					{
						key: 'share',
						label: __( 'Share', 'vulocart' ),
						width: '35%',
						render: ( row ) => (
							<span className="vcr-share">
								<span className="vcr-meter" aria-hidden="true">
									<i style={ { width: `${ share( row.total, totals.total ) }%` } } />
								</span>
								{ `${ share( row.total, totals.total ) }%` }
							</span>
						),
					},
				] }
			/>
		</CardComponent>
	);
}

/** Every figure of every day, week or month: for the books, so folded away until asked for. */
function AllFigures( { report }: { report: Report } ) {
	const { currency } = report;

	return (
		<CardComponent className="vcr-all">
			{ /* A <details>, not the card's own toggle icon: it opens from the keyboard too. */ }
			<details>
				<summary>{ 'month' === report.interval ? __( 'All figures by month', 'vulocart' ) : 'week' === report.interval ? __( 'All figures by week', 'vulocart' ) : __( 'All figures by day', 'vulocart' ) }</summary>
				<PlainTable
					rows={ [ ...report.series ].reverse() }
					rowKey={ ( row ) => row.date }
					columns={ [
						{
							key: 'period',
							label: __( 'Period', 'vulocart' ),
							render: ( row ) => (
								<EntityCellComponent
									tile={ { icon: 'calendar', color: row.orders ? undefined : 'gray' } }
									title={ periodLabel( row.date, report.interval ) }
									separator="dots"
									details={ detailsOf( ordersText( row.orders ), sprintf( /* translators: %d: number of items. */ _n( '%d item', '%d items', row.items, 'vulocart' ), row.items ) ) }
								/>
							),
						},
						{
							key: 'gross',
							label: __( 'Product sales', 'vulocart' ),
							align: 'end',
							render: ( row ) => (
								<EntityCellComponent
									title={ money( row.gross, currency ) }
									separator="dots"
									details={ detailsOf( `${ __( 'Discounts', 'vulocart' ) } ${ money( row.discounts, currency ) }`, `${ __( 'Refunds', 'vulocart' ) } ${ money( row.refunds, currency ) }` ) }
								/>
							),
						},
						{
							key: 'shipping',
							label: __( 'Shipping and tax', 'vulocart' ),
							align: 'end',
							render: ( row ) => <EntityCellComponent title={ money( row.shipping, currency ) } details={ detailsOf( `${ __( 'Tax', 'vulocart' ) } ${ money( row.tax, currency ) }` ) } />,
						},
						{ key: 'net', label: __( 'Net', 'vulocart' ), align: 'end', noWrap: true, isPrimary: true, render: ( row ) => money( row.net, currency ) },
					] }
				/>
				<p className="vcr-foot">
					{ __( 'Sales are paid orders, counted on the day they were placed (store time). Refunds count against the order they belong to. Discounts include coupons and anything else that lowered an order total.', 'vulocart' ) }
				</p>
			</details>
		</CardComponent>
	);
}

/** No sales in these dates: what came before, and the way to the last dates that had some. */
function NoSales( { report, onRange }: { report: Report; onRange: ( from: string, to: string ) => void } ) { // eslint-disable-line no-unused-vars -- parameter names in a type.
	const before = report.previous.totals;
	const last = report.last_sale;
	const days = daysIn( report );

	return (
		<CardComponent>
			<div className="vcr-verdict is-empty">
				<h2>{ sprintf( /* translators: 1: first day, 2: last day. */ __( 'No paid orders from %1$s to %2$s', 'vulocart' ), shortDate( report.from ), shortDate( report.to ) ) }</h2>
				<p>
					{ last
						? before.orders
							? sprintf(
									/* translators: 1: number of orders, 2: amount, 3: date. */
									_n( 'The period before had %1$d order and %2$s in net sales. Your last sale was on %3$s.', 'The period before had %1$d orders and %2$s in net sales. Your last sale was on %3$s.', before.orders, 'vulocart' ),
									before.orders,
									money( before.net, report.currency ),
									shortDate( last )
							  )
							: sprintf( /* translators: %s: date. */ __( 'Your last sale was on %s.', 'vulocart' ), shortDate( last ) )
						: __( 'Your sales show here once an order is paid.', 'vulocart' ) }
				</p>
				{ last && (
					<ButtonInput
						position="left"
						buttons={ [ {
							text: sprintf( /* translators: %d: number of days. */ _n( 'Show the %d day up to then', 'Show the %d days up to then', days, 'vulocart' ), days ),
							onClick: () => onRange( ymd( addDays( parse( last ), 1 - days ) ), last ),
						} ] }
					/>
				) }
			</div>
		</CardComponent>
	);
}

/** The buttons that switch between Sales and the reports other plugins add; nothing when there are none. */
function ViewSwitch( { views, current, onChange }: { views: ReportView[]; current: string; onChange: ( id: string ) => void } ) { // eslint-disable-line no-unused-vars -- a parameter name in a type.
	if ( ! views.length ) {
		return null;
	}

	const all = [ { id: '', label: __( 'Sales', 'vulocart' ) }, ...views ];

	return (
		<TabsComponent
			variant="line"
			tabs={ all }
			activeIndex={ all.findIndex( ( view ) => view.id === current ) }
			onTabChange={ ( index ) => onChange( all[ index ].id ) }
		/>
	);
}

/** VuloCart → Reports: the sales report, or one that another plugin adds. */
export function ReportsPage() {
	const views = useMemo( () => applyFilters( 'vulocart_reports_views', [] ) as ReportView[], [] );
	const [ current, setCurrent ] = useState( '' );
	const view = views.find( ( { id } ) => id === current );
	const viewSwitch = <ViewSwitch views={ views } current={ current } onChange={ setCurrent } />;

	if ( ! view ) {
		return <SalesReport viewSwitch={ viewSwitch } />;
	}

	return (
		<ContainerComponent general>
			<ColumnComponent>
				<NavigatorHeaderComponent headerIcon="analytics" headerTitle={ view.label } headerDescription={ view.description } />
				<div className="vcr">
					{ viewSwitch }
					{ view.render() }
				</div>
			</ColumnComponent>
		</ContainerComponent>
	);
}

/**
 * Sales for any dates against the period just before, in the order a store owner decides: did it go up or down and
 * why (`Overview`), what to do about it (`Actions`), then the products, customers, coupons and payments behind it. The
 * full table is folded away and downloads as CSV. Backed by `GET /reports/sales` (RestAPI\Controllers\Reports).
 */
function SalesReport( { viewSwitch }: { viewSwitch: ReactNode } ) {
	const [ range, setRange ] = useState< Range | null >( null );
	const [ interval, setIntervalChoice ] = useState< Interval | '' >( '' );
	const [ report, setReport ] = useState< Report | null >( null );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState< string | null >( null );

	useEffect( () => {
		let stale = false;

		setLoading( true );
		setError( null );

		axios
			.get< Report >( getApiLink( vulocartLocalizer, 'reports/sales' ), {
				headers: { 'X-WP-Nonce': vulocartLocalizer.nonce },
				params: { ...( range ?? {} ), ...( interval ? { interval } : {} ) },
			} )
			.then( ( { data } ) => ! stale && setReport( data ) )
			.catch( ( failure ) => ! stale && setError( failure?.response?.data?.message ?? __( 'The report could not be loaded.', 'vulocart' ) ) )
			.finally( () => ! stale && setLoading( false ) );

		// Dates picked quickly after each other: only the last answer counts.
		return () => {
			stale = true;
		};
	}, [ range, interval ] );

	/** New dates choose their own day, week or month again. */
	const show = ( dates: Range ) => {
		setIntervalChoice( '' );
		setRange( dates );
	};

	const exportCsv = () => {
		if ( ! report ) {
			return;
		}

		const amount = ( key: keyof Totals ) => ( { label: '', value: ( row: Point ) => row[ key ].toFixed( 2 ) } );

		downloadCsv(
			{
				date: { label: __( 'Period', 'vulocart' ), value: ( row ) => row.date },
				orders: { label: __( 'Orders', 'vulocart' ), value: ( row ) => row.orders },
				items: { label: __( 'Items sold', 'vulocart' ), value: ( row ) => row.items },
				gross: { ...amount( 'gross' ), label: __( 'Product sales', 'vulocart' ) },
				discounts: { ...amount( 'discounts' ), label: __( 'Discounts', 'vulocart' ) },
				shipping: { ...amount( 'shipping' ), label: __( 'Shipping', 'vulocart' ) },
				tax: { ...amount( 'tax' ), label: __( 'Tax', 'vulocart' ) },
				total: { ...amount( 'total' ), label: __( 'Total sales', 'vulocart' ) },
				refunds: { ...amount( 'refunds' ), label: __( 'Refunds', 'vulocart' ) },
				net: { ...amount( 'net' ), label: __( 'Net sales', 'vulocart' ) },
			},
			report.series,
			`vulocart-sales-${ report.from }-to-${ report.to }`
		);
	};

	const sold = !! report && report.totals.orders > 0;
	// Orders made by hand have no payment method; a table of only those says nothing.
	const paid = !! report && report.payment_methods.some( ( { method } ) => method );

	return (
		<ContainerComponent general>
			<ColumnComponent>
				<NavigatorHeaderComponent
					headerIcon="analytics"
					headerTitle={ __( 'Reports', 'vulocart' ) }
					headerDescription={ __( 'What changed in your sales, why, and what to do about it.', 'vulocart' ) }
					headerCustomContent={ report ? (
						<div className="vcr-head-actions">
							<DatesMenu value={ range ?? report } today={ report.today } onChange={ show } />
							{ sold && <ButtonInput wrapperClass="is-inline" buttons={ [ { text: __( 'Export CSV', 'vulocart' ), icon: 'download', color: 'secondary', onClick: exportCsv } ] } /> }
						</div>
					) : undefined }
				/>

				<div className={ `vcr${ loading ? ' is-loading' : '' }` } aria-busy={ loading }>
					{ viewSwitch }
					{ error && (
						<CardComponent>
							<div role="alert">{ error }</div>
						</CardComponent>
					) }

					{ report && ! sold && <NoSales report={ report } onRange={ ( from, to ) => show( { from, to } ) } /> }

					{ report && sold && (
						<>
							<div className="vcr-main">
								<div>
									<Overview report={ report } onInterval={ setIntervalChoice } />
									<Products report={ report } />
								</div>
								<div>
									<Actions report={ report } />
									<Customers report={ report } />
									<NetSales report={ report } />
								</div>
							</div>
							{ ( report.coupons.length > 0 || paid ) && (
								<div className={ `vcr-grid${ report.coupons.length && paid ? '' : ' is-single' }` }>
									{ report.coupons.length > 0 && <Coupons report={ report } /> }
									{ paid && <Payments report={ report } /> }
								</div>
							) }
							<AllFigures report={ report } />
						</>
					) }
				</div>
			</ColumnComponent>
		</ContainerComponent>
	);
}

export default ReportsPage;
