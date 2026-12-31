import { useState } from 'react';
import type { ComponentType } from 'react';
import { __ } from '@wordpress/i18n';
import {
	CardComponent,
	ColumnComponent,
	PopupComponent,
	ProPopupComponent,
	SectionComponent,
} from '@zyra/components';
import { BlurredProContent } from '../../components/UpgradeToProOverlay';
import ReportsDummyRows from './ReportsDummyRows';
import { useFilterSlot } from '../../services/useFilterSlot';

interface ReportHistoryTableProps {
	refreshSignal?: number;
}

const ReportHistoryTable = ({ refreshSignal }: ReportHistoryTableProps) => {
	const [isProPopupOpen, setIsProPopupOpen] = useState(false);
	const RealPanel = useFilterSlot<
		ComponentType<{ refreshSignal?: number }>
	>('vulopilot_report_history_panel');

	const title = __('Report History', 'vulopilot');
	const desc = __('A complete log of all generated reports.', 'vulopilot');

	if (RealPanel) {
		return (
			<ColumnComponent>
				<div id="reports-history">
					<SectionComponent variant="list" title={title} desc={desc} />
					<RealPanel refreshSignal={refreshSignal} />
				</div>
			</ColumnComponent>
		);
	}

	return (
		<CardComponent
			id="reports-history"
			title={title}
			titleIcon="clock"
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

export default ReportHistoryTable;
