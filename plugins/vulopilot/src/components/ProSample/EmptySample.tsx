import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';

interface EmptySampleProps {
	/** Made-up rows in the real list's shape. */
	children: ReactNode;
	/** What is missing, e.g. "No conversations yet". */
	title: string;
	/** One line on what the list will show. */
	text: string;
	/** The real next step, e.g. "Ask AI Copilot". */
	actionLabel: string;
	onAction: () => void;
	icon?: string;
}

/**
 * A list with nothing in it yet: a CardComponent that says what is missing and runs the real next step, holding sample
 * rows in the list's own shape. ProSample without the Pro tag (VuloPilot Pro has the same component for its own
 * tables). Use it where empty means "not started yet", never where empty is good news.
 */
const EmptySample = ({ children, title, text, actionLabel, onAction, icon = 'info' }: EmptySampleProps) => (
	<CardComponent
		titleIcon={icon}
		title={title}
		desc={text}
		badges={[{ text: __('Sample data', 'vulopilot') }]}
		action={<ButtonInput buttons={{ text: actionLabel, color: 'purple-bg', onClick: onAction }} />}
	>
		{children}
	</CardComponent>
);

export default EmptySample;
