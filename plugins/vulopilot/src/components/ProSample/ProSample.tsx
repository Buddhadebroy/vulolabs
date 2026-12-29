import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, PopupComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';
import ShowProPopup from '../Popup/Popup';
import type { ProFeature } from '../Popup/Popup';

interface ProSampleProps {
	/** What the section shows with Pro: made-up content in the real section's shape. */
	children: ReactNode;
	/** The feature this section is; the Pro popup lists it first. */
	feature: ProFeature;
	/** One line beside the Pro tag. */
	text: string;
	/** The button, e.g. "Unlock daily trends". */
	cta: string;
}

/**
 * A Pro-only section on the free plugin: a CardComponent marked "Pro" and "Sample data", holding the section's sample
 * content. Its button opens the Pro popup, which lists this feature first. Free ships no code for the
 * feature itself - only this picture of it - so nothing in the free plugin is locked.
 */
const ProSample = ({ children, feature, text, cta }: ProSampleProps) => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<>
			<CardComponent
				title={text}
				badges={[{ text: __('Pro', 'vulopilot') }, { text: __('Sample data', 'vulopilot') }]}
				action={<ButtonInput buttons={{ text: cta, color: 'purple-bg', onClick: () => setIsOpen(true) }} />}
			>
				{children}
			</CardComponent>

			{isOpen && (
				<PopupComponent position="lightbox" open onClose={() => setIsOpen(false)} width={46} height="auto">
					<ShowProPopup feature={feature} />
				</PopupComponent>
			)}
		</>
	);
};

export default ProSample;
