/**
 * Reads the active theme's own default button look and hands it to the checkout as CSS variables, so the primary
 * button and every control's corner radius follow the theme without the checkout knowing which theme it is.
 * Anything the theme doesn't define (a classic theme with no button styles reads as transparent) is left alone,
 * and checkout-engine.scss's own values stay in force.
 *
 * Probes a bare, classless <button> rather than a `.wp-element-button`-classed one: core ships its own
 * `:where(.wp-element-button)` default, which can outrank a theme's real (but unlayered) `button` rule once that
 * class is present, so a classed probe can read core's generic grey instead of the theme's actual button colour
 * (confirmed on Astra). A bare button has no such collision and reflects what the theme itself renders for an
 * unstyled button.
 */
export function applyThemeTokens( root: HTMLElement | null ): void {
	if ( ! root ) {
		return;
	}

	const probe = document.createElement( 'button' );

	probe.setAttribute( 'aria-hidden', 'true' );
	probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;';
	root.appendChild( probe );

	const styles = window.getComputedStyle( probe );
	const background = styles.backgroundColor;
	const color = styles.color;
	const radius = styles.borderTopLeftRadius;

	root.removeChild( probe );

	const isSet = ( value: string ) => '' !== value && 'transparent' !== value && ! /^rgba\(\s*0,\s*0,\s*0,\s*0\s*\)$/.test( value );

	if ( isSet( background ) && isSet( color ) ) {
		root.style.setProperty( '--vc-accent', background );
		root.style.setProperty( '--vc-on-accent', color );
	}

	if ( radius && '' !== radius ) {
		root.style.setProperty( '--vc-ctl', radius );
	}
}
