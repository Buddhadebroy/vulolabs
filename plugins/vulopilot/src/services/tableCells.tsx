import { __ } from '@wordpress/i18n';
import {
	BadgeComponent,
	ChartComponent,
	TrendIndicatorComponent,
	TypographyComponent,
} from '@zyra/components';
import { COLOR_PALETTE } from '@zyra/core';
import type { EntityCellTile } from '@zyra/components';
import type { ReactNode } from 'react';
import type { FindingSeverity } from './getSeverityClass';

/**
 * What the admin tables share: the coloured square in front of a row and the pill or dot beside its name, so the same
 * thing looks the same in every table.
 */

const SEVERITY: Record<FindingSeverity, { label: string; color: string; icon: string }> = {
	critical: { label: __('Critical', 'vulopilot'), color: 'red', icon: 'attention' },
	high: { label: __('High', 'vulopilot'), color: 'red', icon: 'attention' },
	medium: { label: __('Medium', 'vulopilot'), color: 'warning', icon: 'info' },
	low: { label: __('Low', 'vulopilot'), color: 'blue', icon: 'info' },
	info: { label: __('Info', 'vulopilot'), color: 'gray', icon: 'info' },
};

export const isSevere = (severity: string): boolean => ['critical', 'high'].includes(severity);

export const severityTile = (severity: FindingSeverity): EntityCellTile => ({
	icon: SEVERITY[severity]?.icon ?? 'info',
	color: SEVERITY[severity]?.color,
});

export const SeverityPill = ({ severity }: { severity: FindingSeverity }) => (
	<BadgeComponent color={SEVERITY[severity]?.color ?? 'gray'} text={SEVERITY[severity]?.label ?? severity} />
);

/** Every kind of page has its own icon and colour, so a list of mixed pages can be told apart at first look. */
const PAGE_KINDS: Record<string, EntityCellTile> = {
	homepage: { icon: 'home', color: 'blue' },
	page: { icon: 'document', color: 'teal' },
	post: { icon: 'create', color: 'orange' },
	product: { icon: 'cart', color: 'violet' },
	category: { icon: 'folder-open', color: 'violet' },
	tag: { icon: 'coupon', color: 'pink' },
	search: { icon: 'search', color: 'sky' },
	archive: { icon: 'calendar', color: 'gray' },
	author: { icon: 'person', color: 'lime' },
};

export const pageKindTile = (kind: string): EntityCellTile => PAGE_KINDS[kind] ?? PAGE_KINDS.page;

/** A 0-100 score as a small ring, green from `good` and orange from `fair` up; `caption` names it under the ring. */
export const ScoreCell = ({
	score,
	good = 70,
	fair = 40,
	caption,
}: {
	score?: number | null;
	good?: number;
	fair?: number;
	caption?: ReactNode;
}) => {
	const isMissing = null === score || undefined === score;

	if (isMissing && !caption) {
		return <QuietText>–</QuietText>;
	}

	const color = isMissing ? 'gray' : score >= good ? 'green' : score >= fair ? 'orange' : 'red';

	return (
		<ChartComponent
			type="ring"
			height={42}
			color={COLOR_PALETTE[color]}
			dataKey="score"
			data={[{ score: score ?? 0 }]}
			centerLabel={isMissing ? '–' : score}
			caption={caption}
		/>
	);
};

/** How much a number went up or down; `steady` is shown for "it did not move" and for "nothing to compare with". */
export const ChangeCell = ({
	change,
	suffix = '',
	steady = '–',
}: {
	change?: number | null;
	suffix?: string;
	steady?: ReactNode;
}) =>
	change ? (
		<TrendIndicatorComponent value={change} suffix={suffix} decimals={0} showSign={false} />
	) : (
		<QuietText>{steady}</QuietText>
	);

export const QuietText = ({ children }: { children: ReactNode }) => (
	<TypographyComponent as="span" variant="body-md" color="gray">
		{children}
	</TypographyComponent>
);
