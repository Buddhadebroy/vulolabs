import React from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, ListComponent } from '@zyra/components';


/** What the Copilot will and will not change - the trust contract, in view rather than behind a tooltip. */
const CopilotScopeCard: React.FC = () => (
	<CardComponent
		title={__('What Copilot does', 'vulopilot')}
		desc={__('Nothing changes on your site without your say.', 'vulopilot')}
	>
		<ListComponent
			variant="rows"
			className="scope"
			items={[
				{
					id: 'posts',
					icon: 'edit',
					tone: 'green',
					tileSize: 'sm',
					title: __('Writes blog posts', 'vulopilot'),
					desc: __('Saved as drafts and logged to History, with Undo.', 'vulopilot'),
				},
				{
					id: 'advice',
					icon: 'search-discovery',
					tone: 'blue',
					tileSize: 'sm',
					title: __('Advises on the rest', 'vulopilot'),
					desc: __('SEO, speed, security and store answers based on your real data.', 'vulopilot'),
				},
				{
					id: 'approval',
					icon: 'approval',
					tone: 'primary',
					tileSize: 'sm',
					title: __('Asks before going live', 'vulopilot'),
					desc: __('Even with Auto-apply on, fixes wait for your approval.', 'vulopilot'),
				},
			]}
		/>
	</CardComponent>
);

export default CopilotScopeCard;
