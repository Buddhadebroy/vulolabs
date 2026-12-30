import type { ReactNode } from 'react';
import { ColumnComponent, ContainerComponent } from '@zyra/components';
import SectionedIssuesTable, {
	SectionedIssuesTab,
} from './SectionedIssuesTable';

export interface FindingsSection {
	key: string;
	title: string;
	description: string;
	/** Adminfont icon name. */
	icon?: string;
	emptyMessage: string;
	scannerIds: string[];
	locked?: boolean;
	proModule?: string;
}

/** DOM anchor id the issue list below carries. */
export const SECTIONED_FINDINGS_TABLE_ID = 'protect-my-site-sectioned-issues-table';

interface SectionedFindingsTabProps {
	title: string;
	sections: FindingsSection[];
	activeTab: SectionedIssuesTab;
	// eslint-disable-next-line no-unused-vars
	onTabChange: (tab: SectionedIssuesTab) => void;
	header?: ReactNode;
	footer?: ReactNode;
}

/** The issue list, with the page's own cards above and below it. */
const SectionedFindingsTab = ({
	title,
	sections,
	activeTab,
	onTabChange,
	header,
	footer,
}: SectionedFindingsTabProps) => (
	<ContainerComponent>
		<ColumnComponent>
			{header}
			<SectionedIssuesTable
				id={SECTIONED_FINDINGS_TABLE_ID}
				title={title}
				sections={sections}
				activeTab={activeTab}
				onTabChange={onTabChange}
			/>
			{footer}
		</ColumnComponent>
	</ContainerComponent>
);

export default SectionedFindingsTab;
