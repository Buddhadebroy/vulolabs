import { __ } from '@wordpress/i18n';
import { ToggleInput } from '@zyra/inputs';
import type { Priority } from './issuesTypes';

interface PriorityFilterProps {
	value: Priority;
	// eslint-disable-next-line no-unused-vars
	onChange: (priority: Priority) => void;
}

/** Every issue list's "Any priority / High / Medium / Low" switch. */
const PriorityFilter = ({ value, onChange }: PriorityFilterProps) => (
	<ToggleInput
		variant="filled"
		size="sm"
		ariaLabel={__('Priority', 'vulopilot')}
		value={value}
		onChange={(next) => onChange(next as Priority)}
		options={[
			// No counts: the server counts findings, while the lists' rows are groups.
			{ value: 'all', label: __('Any priority', 'vulopilot') },
			{ value: 'high', label: __('High', 'vulopilot') },
			{ value: 'medium', label: __('Medium', 'vulopilot') },
			{ value: 'low', label: __('Low', 'vulopilot') },
		]}
	/>
);

export default PriorityFilter;
