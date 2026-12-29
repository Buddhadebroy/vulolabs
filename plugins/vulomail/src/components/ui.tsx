import { __ } from '@wordpress/i18n';
import { createUiKit } from '@zyra/components';

/** VuloMail's UI kit: zyra's, with the styles ui.scss includes. */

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
} = createUiKit(() => ({
	morning: __('Good morning', 'vulomail'),
	afternoon: __('Good afternoon', 'vulomail'),
	evening: __('Good evening', 'vulomail'),
}));
