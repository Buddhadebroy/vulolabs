/* global notifimaAppLocalizer */
import type { ReactNode } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { LockedPreviewComponent } from '@zyra/components';
import ShowProPopup, { type ProFeature } from './Popup';

interface LockedPreviewProps {
	/** The page drawn with sample rows: the same zyra table the real page uses. */
	children: ReactNode;
	/** The page this is (title, description, icon); the card names it and the Pro popup lists it first. */
	feature: ProFeature;
	/** A free page with nothing in it yet passes its own heading and actions instead of the Pro ones. */
	heading?: string;
	actions?: ReactNode;
	/** The card's footer line; defaults to the Pro one. */
	note?: string;
}

/** A Pro-only page while Notifima Pro isn't active: zyra's locked preview with this plugin's texts and Pro popup. */
export function LockedPreview( {
	children,
	feature,
	heading,
	actions,
	note,
}: LockedPreviewProps ) {
	return (
		<LockedPreviewComponent
			feature={ feature }
			heading={ heading }
			actions={ actions }
			note={ note }
			pricingUrl={ notifimaAppLocalizer.pro_url }
			popupContent={ <ShowProPopup feature={ feature } /> }
			labels={ {
				pro: __( 'Pro', 'woocommerce-product-stock-alert' ),
				lockedTitle: ( title ) =>
					sprintf(
						/* translators: %s: page title. */
						__( '%s comes with Notifima Pro', 'woocommerce-product-stock-alert' ),
						title
					),
				upgrade: __( 'Upgrade to Pro', 'woocommerce-product-stock-alert' ),
				seePricing: __( 'See pricing', 'woocommerce-product-stock-alert' ),
				note: __(
					'A preview with sample data. Your own records show here once it is on.',
					'woocommerce-product-stock-alert'
				),
			} }
		>
			{ children }
		</LockedPreviewComponent>
	);
}

export default LockedPreview;
