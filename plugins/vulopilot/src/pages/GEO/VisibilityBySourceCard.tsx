/* global vulopilotAppLocalizer */
import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import {
	CardComponent,
	PopupComponent,
	ProPopupComponent,
} from '@zyra/components';
import { BlurredProContent } from '../../components/UpgradeToProOverlay';
import { useFilterSlot } from '../../services/useFilterSlot';
import './SeoVisibility.scss';

/** Inert example rows, clearly not real numbers. */
const DUMMY_SOURCES = [
	{ key: 'organic', label: __('Organic search', 'vulopilot'), sessions: 5491, percent: 44 },
	{ key: 'direct', label: __('Direct', 'vulopilot'), sessions: 2870, percent: 23 },
	{ key: 'referral', label: __('Referral', 'vulopilot'), sessions: 1622, percent: 13 },
	{ key: 'social', label: __('Organic social', 'vulopilot'), sessions: 1123, percent: 9 },
	{ key: 'ai', label: __('AI referrals', 'vulopilot'), sessions: 374, percent: 3 },
];

/** Google Analytics sessions by channel. */
const VisibilityBySourceCard = () => {
	const ProCard = useFilterSlot('vulopilot_visibility_by_source_card');
	const [isProPopupOpen, setIsProPopupOpen] = useState(false);

	if (ProCard) {
		return <ProCard />;
	}

	return (
		<>
			<CardComponent
				title={__('Traffic by Source', 'vulopilot')}
				titleIcon="analytics"
				desc={__('Sessions from Google Analytics 4 · Last 30 days', 'vulopilot')}
			>
				<BlurredProContent
					contentClassName="visibility-source-dummy"
					onClick={() => setIsProPopupOpen(true)}
				>
					<div className="visibility-source-dummy-total">12,480</div>
					{DUMMY_SOURCES.map((source) => (
						<div key={source.key} className={`visibility-source-dummy-row is-${source.key}`}>
							<span className="visibility-source-dummy-dot" />
							<span className="visibility-source-dummy-name">{source.label}</span>
							<span className="visibility-source-dummy-bar">
								<span style={{ width: `${source.percent * 2}%` }} />
							</span>
							<span>{source.sessions.toLocaleString()}</span>
							<span>{source.percent}%</span>
						</div>
					))}
				</BlurredProContent>
			</CardComponent>
			<PopupComponent
				open={isProPopupOpen}
				onClose={() => setIsProPopupOpen(false)}
				width={31.25}
				height="auto"
				position="lightbox"
			>
				{vulopilotAppLocalizer.is_data_populated ? (
					<ProPopupComponent moduleName="geo-analysis" />
				) : (
					<ProPopupComponent />
				)}
			</PopupComponent>
		</>
	);
};

export default VisibilityBySourceCard;
