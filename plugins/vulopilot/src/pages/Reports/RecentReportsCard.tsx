import { useState } from 'react';
import type { ComponentType } from 'react';
import { __ } from '@wordpress/i18n';
import { scrollToId } from '@zyra/core';
import {
	CardComponent,
	ColumnComponent,
	PopupComponent,
	ProPopupComponent,
	SectionComponent,
} from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';
import { BlurredProContent } from '../../components/UpgradeToProOverlay';
import ReportsDummyRows from './ReportsDummyRows';
import { useFilterSlot } from '../../services/useFilterSlot';

interface RecentReportsCardProps {
	days: number;
	refreshSignal?: number;
}

const RecentReportsCard = ({ days, refreshSignal }: RecentReportsCardProps) => {
	const [isProPopupOpen, setIsProPopupOpen] = useState(false);
	const RealPanel = useFilterSlot<
		ComponentType<{ days: number; refreshSignal?: number }>
	>('vulopilot_recent_reports_panel');

	const title = __('Recent Reports', 'vulopilot');
	const desc = __('Your latest generated reports.', 'vulopilot');

	if (RealPanel) {
		return (
			<ColumnComponent>
				<SectionComponent
					variant="list"
					title={title}
					desc={desc}
					rightContent={
						<ButtonInput
							buttons={[
								{
									text: __('View All Reports', 'vulopilot'),
									rightIcon: 'arrow-right',
									color: 'text-primary',
									onClick: () => scrollToId('reports-history'),
								},
							]}
						/>
					}
				/>
				<RealPanel days={days} refreshSignal={refreshSignal} />
			</ColumnComponent>
		);
	}

	return (
		<CardComponent
			title={title}
			titleIcon="document"
			desc={desc}
		>
			<BlurredProContent
				contentClassName="reports-dummy-content"
				onClick={() => setIsProPopupOpen(true)}
			>
				<ReportsDummyRows />
			</BlurredProContent>
			<PopupComponent
				open={isProPopupOpen}
				onClose={() => setIsProPopupOpen(false)}
				width={31.25}
				height="auto"
				position="lightbox"
			>
				<ProPopupComponent />
			</PopupComponent>
		</CardComponent>
	);
};

export default RecentReportsCard;
