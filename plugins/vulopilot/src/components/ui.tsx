import { __ } from '@wordpress/i18n';
import { createUiKit } from '@zyra/components';

/** VuloPilot's UI kit: zyra's, with the styles ui.scss includes. */

export { scoreTone } from '@zyra/components';
export type { UiKitTone as Tone, UiKitStatus as Status } from '@zyra/components';

export const {
	IconTile,
	SectionHead,
	Segmented,
	Kpi,
	KpiGrid,
	Pill,
	EmptyState,
	Skeleton,
	greeting,
	Delta,
	ScoreRing,
} = createUiKit(() => ({
	morning: __('Good morning', 'vulopilot'),
	afternoon: __('Good afternoon', 'vulopilot'),
	evening: __('Good evening', 'vulopilot'),
	outOf100: __('of 100', 'vulopilot'),
}));
