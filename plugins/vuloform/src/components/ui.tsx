import { __ } from '@wordpress/i18n';
import { createUiKit } from '@zyra/components';

/** VuloForm's UI kit: zyra's, with the styles ui.scss includes. */

export { percentChange } from '@zyra/components';
export type { UiKitTone as Tone, UiKitStatus as Status } from '@zyra/components';

export const {
	Segmented,
	EmptyState,
	greeting,
} = createUiKit(() => ({
	morning: __('Good morning', 'vuloform'),
	afternoon: __('Good afternoon', 'vuloform'),
	evening: __('Good evening', 'vuloform'),
}));
