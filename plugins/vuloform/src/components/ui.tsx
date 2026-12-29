import { __ } from '@wordpress/i18n';
import { createUiKit } from '@zyra/components';

/** VuloForm's UI kit: zyra's, with the styles ui.scss includes. */

export { percentChange } from '@zyra/components';
export type { UiKitTone as Tone, UiKitStatus as Status } from '@zyra/components';

export const {
	Icon,
	IconTile,
	SectionHead,
	Segmented,
	Kpi,
	KpiGrid,
	Pill,
	EmptyState,
	Skeleton,
	greeting,
	SamplePreview,
} = createUiKit(() => ({
	morning: __('Good morning', 'vuloform'),
	afternoon: __('Good afternoon', 'vuloform'),
	evening: __('Good evening', 'vuloform'),
	sampleNote: __('A preview with sample data. Your own records show here once there are some.', 'vuloform'),
}));
