/* global notifimaAppLocalizer */

/** "$1,240" in the store's currency (whole amounts in tiles, `cents` where they matter). */
export const formatMoney = (
	amount: number | string,
	currency = notifimaAppLocalizer.currency || 'USD',
	cents = false
): string => {
	const digits = cents ? 2 : 0;

	try {
		return new Intl.NumberFormat(undefined, {
			style: 'currency',
			currency,
			currencyDisplay: 'narrowSymbol',
			minimumFractionDigits: digits,
			maximumFractionDigits: digits,
		}).format(Number(amount));
	} catch {
		return new Intl.NumberFormat(undefined, {
			maximumFractionDigits: digits,
		}).format(Number(amount));
	}
};

/** A product's price with cents, or a dash when it has none. */
export const formatPrice = (amount?: number | string | null): string =>
	null == amount || '' === amount
		? '—'
		: formatMoney(amount, undefined, true);
