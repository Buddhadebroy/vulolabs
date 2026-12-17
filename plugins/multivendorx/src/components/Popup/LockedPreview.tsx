/* global multivendorxAppLocalizer */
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

/** A Pro-only page while MultiVendorX Pro isn't active: zyra's locked preview with this plugin's texts and Pro popup. */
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
			pricingUrl={ multivendorxAppLocalizer.shop_url }
			popupContent={ <ShowProPopup feature={ feature } /> }
			labels={ {
				pro: __( 'Pro', 'dc-woocommerce-multi-vendor' ),
				lockedTitle: ( title ) =>
					sprintf(
						/* translators: %s: page title. */
						__( '%s comes with MultiVendorX Pro', 'dc-woocommerce-multi-vendor' ),
						title
					),
				upgrade: __( 'Upgrade to Pro', 'dc-woocommerce-multi-vendor' ),
				seePricing: __( 'See pricing', 'dc-woocommerce-multi-vendor' ),
				note: __(
					'A preview with sample data. Your own records show here once it is on.',
					'dc-woocommerce-multi-vendor'
				),
			} }
		>
			{ children }
		</LockedPreviewComponent>
	);
}

export default LockedPreview;
