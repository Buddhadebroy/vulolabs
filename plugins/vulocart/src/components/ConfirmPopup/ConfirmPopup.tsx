import { __ } from '@wordpress/i18n';
import { ConfirmPopupComponent, PopupComponent } from '@zyra/components';

interface ConfirmPopupProps {
	open: boolean;
	title: string;
	message: string;
	confirmText?: string;
	onConfirm: () => void;
	onCancel: () => void;
}

/**
 * Lightbox confirmation, used instead of `window.confirm()`. It uses the shared popup markup and classes.
 */
export function ConfirmPopup( { open, title, message, confirmText, onConfirm, onCancel }: ConfirmPopupProps ) {
	return (
		<PopupComponent position="lightbox" open={ open } onClose={ onCancel } width={ 31.25 } height="auto">
			<ConfirmPopupComponent
				title={ title }
				message={ message }
				confirmText={ confirmText ?? __( 'Delete', 'vulocart' ) }
				cancelText={ __( 'Cancel', 'vulocart' ) }
				onConfirm={ onConfirm }
				onCancel={ onCancel }
			/>
		</PopupComponent>
	);
}

export default ConfirmPopup;
