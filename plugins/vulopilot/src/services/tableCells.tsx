import { __ } from '@wordpress/i18n';
import { BadgeComponent } from '@zyra/components';
import type { EntityCellTile } from '@zyra/components';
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
