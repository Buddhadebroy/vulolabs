/* global multivendorxAppLocalizer */
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { _n, sprintf, __ } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';
import { ComposableMap, Geographies, Geography } from 'react-simple-maps';
import { TableCard } from '@zyra/table';
import { formatLocalDate } from '@/services/commonFunction';

const GEO_URL = multivendorxAppLocalizer.world_atlas_url;

type MapStats = {
	[countryCode: string]: {
		hits_count: number;
	};
};

type VisitorMapResponse = {
	map_stats: MapStats;
	colors: Record<string, string>;
};

type VisitorsMapProps = {
	dateRange: {
		startDate: string;
		endDate: string;
	};
};

/** The country's name in the site's language; the code itself when it is not a country. */
const getCountryName = (code: string) => {
	try {
		return new Intl.DisplayNames([document.documentElement.lang || 'en'], {
			type: 'region',
		}).of(code.toUpperCase());
	} catch {
		return code.toUpperCase();
	}
};

const VisitorsMap: React.FC<VisitorsMapProps> = ({ dateRange }) => {
	const [data, setData] = useState<VisitorMapResponse | null>(null);
	const [tooltip, setTooltip] = useState<string>('');
	const [loading, setLoading] = useState<boolean>(true);

	useEffect(() => {
		setLoading(true);
		axios({
			method: 'GET',
			url: getApiLink(multivendorxAppLocalizer, 'stores'),
			headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
			params: {
				visitorMap: true,
				id: multivendorxAppLocalizer.store_id,
				start_date: formatLocalDate(dateRange.startDate),
				end_date: formatLocalDate(dateRange.endDate),
			},
		}).then((response) => {
			setData(response.data);
			setLoading(false);
		});
	}, [dateRange]);

	const getCountryCode = (geo): string | null => {
		const name = geo?.properties?.name;
		if (!name) {
			return null;
		}
		return name.toLowerCase();
	};

	const handleMouseEnter = (geo) => {
		const code = getCountryCode(geo);
		if (!code || !data) {
			return;
		}

		const hits = data.map_stats[code]?.hits_count ?? 0;
		setTooltip(
			sprintf(
				/* translators: 1: Country name, 2: Number of visitors. */
				_n('%1$s - %2$d visitor', '%1$s - %2$d visitors', hits, 'dc-woocommerce-multi-vendor'),
				geo.properties.name,
				hits
			)
		);
	};

	const tableRows = data
		? Object.entries(data.map_stats)
				.map(([code, value]) => ({
					country: getCountryName(code),
					info_icon: 'geo-location',
					info_descriptions: [{ value: code.toUpperCase() }],
					visitors: value.hits_count,
				}))
				.sort((a, b) => b.visitors - a.visitors)
		: [];

	return (
		<>
			{!loading && data && (
				<div style={{ position: 'relative' }}>
					{tooltip && (
						<div
							style={{
								position: 'absolute',
								top: 10,
								left: 10,
								background: 'var(--background-color)',
								color: 'var(--color-primary)',
								padding: '0.5rem 1rem',
								borderRadius: '0.25rem',
								fontSize: '1rem',
								pointerEvents: 'none',
								zIndex: 10,
							}}
						>
							{tooltip}
						</div>
					)}

					<ComposableMap projectionConfig={{ scale: 145 }}>
						<Geographies geography={GEO_URL}>
							{({ geographies }) =>
								geographies.map((geo) => {
									const code = getCountryCode(geo);
									const fill =
										(code && data.colors[code]) ||
										'var(--text-color-faint)';

									return (
										<Geography
											key={geo.rsmKey}
											geography={geo}
											fill={fill}
											stroke="var(--color-on-accent)"
											style={{
												default: { outline: 'none' },
												hover: {
													fillOpacity: 0.7,
													outline: 'none',
												},
											}}
											onMouseEnter={() =>
												handleMouseEnter(geo)
											}
											onMouseLeave={() => setTooltip('')}
										/>
									);
								})
							}
						</Geographies>
					</ComposableMap>

					{tableRows.length > 0 && (
						<TableCard
							variant="framed"
							showMenu={false}
							headers={{
								country: {
									label: __(
										'Country',
										'dc-woocommerce-multi-vendor'
									),
									type: 'record',
									iconKey: 'info_icon',
									descriptionKey: 'info_descriptions',
								},
								visitors: {
									label: __(
										'Visitors',
										'dc-woocommerce-multi-vendor'
									),
									align: 'end',
									flex: '0 0 7rem',
									strong: true,
								},
							}}
							rows={tableRows}
						/>
					)}
				</div>
			)}
		</>
	);
};

export default VisitorsMap;
