import { SettingToggle } from '@zyra/components';

interface SwitchProps {
	name: string;
	label: string;
	desc?: string;
	checked: boolean;
	// eslint-disable-next-line no-unused-vars
	onChange: (checked: boolean) => void;
}

/**
 * An on/off setting on one line: what it is on the left, zyra's toggle on the right.
 */
const Switch = ({ name, label, desc, checked, onChange }: SwitchProps) => (
	<div className="vulobackup-switch-row" data-setting={name}>
		<span className="vulobackup-switch-text">
			<span className="vulobackup-control-label">{label}</span>
			{desc && <span className="vulobackup-control-desc">{desc}</span>}
		</span>
		<SettingToggle label={false} ariaLabel={label} checked={checked} onChange={onChange} />
	</div>
);

export default Switch;
