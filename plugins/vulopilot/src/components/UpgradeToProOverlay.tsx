import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { DummyDataComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';

/**
 * A sample of a section that is not on yet, a strip under it saying what turns it on, and a note that the figures are
 * made up. Sits inside the section's own card, so it draws no card of its own.
 */
export const BlurredProContent = ({
	contentClassName,
	onClick,
	children,
	isPro = true,
	title = __('Available with VuloPilot Pro', 'vulopilot'),
	desc = __('Unlock the full VuloPilot toolkit', 'vulopilot'),
	buttonText = __('Unlock with Pro', 'vulopilot'),
	note = __('This is dummy data for visualization purposes only.', 'vulopilot'),
}: {
	contentClassName: string;
	onClick: () => void;
	children: ReactNode;
	/** `false` when something other than Pro turns the section on (a module, VuloCloud): no Pro tag. */
	isPro?: boolean;
	title?: string;
	desc?: string;
	buttonText?: string;
	/** `''` hides it, for a preview that shows no made-up figures. */
	note?: string;
}) => (
	<DummyDataComponent
		variant="banner"
		feature={{ title, description: '' }}
		description={desc}
		cta={buttonText}
		onUpgrade={onClick}
		actions={
			isPro ? undefined : (
				<ButtonInput buttons={[{ text: buttonText, color: 'primary', onClick }]} />
			)
		}
		note={note}
		labels={{ pro: __('Pro', 'vulopilot'), sample: __('Sample', 'vulopilot') }}
	>
		<div className={contentClassName}>{children}</div>
	</DummyDataComponent>
);
