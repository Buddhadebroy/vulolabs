import React from 'react';
import { __, sprintf } from '@wordpress/i18n';
import {
	AnalyticsComponent,
	ButtonInput,
	CardComponent,
	SkeletonComponent,
} from '@zyra/components';
import { formatCurrency, formatDate } from '../../services/commonFunction';

/** The store wallet as `GET transactions/{store_id}` returns it, as far as the summary reads it. */
export interface StoreWallet {
	available_balance?: number | string;
	locking_balance?: number | string;
	reserve_balance?: number | string;
	threshold?: number | string;
	payment_schedules?: string;
	free_withdrawal?: number | string;
	withdrawal_setting?: {
		free_withdrawals?: number | string;
		withdrawal_percentage?: number | string;
		withdrawal_fixed?: number | string;
	}[];
}

/** A completed withdrawal (`transactions?transactionType=Withdrawal`), newest first. */
export interface StorePayout {
	debit?: number | string;
	created_at?: string;
	payment_method?: string;
}

interface WalletSummaryProps {
	wallet: StoreWallet;
	lastPayout?: StorePayout;
	isLoading: boolean;
	onPayOut: () => void;
}

/** "stripe-connect" → "Stripe Connect". */
const formatMethod = (method?: string): string =>
	(method ?? '')
		.replace(/[-_]/g, ' ')
		.replace(/\b\w/g, (char) => char.toUpperCase());

/**
 * Transaction history → Wallet: what the store can be paid now, with the one action that pays it, then the figures that
 * explain that amount (still clearing, held in reserve, the payout minimum, and the last payout). A figure with nothing
 * to show reads "—" with a line saying why. Drawn by zyra's card and `kpi` tiles, so it has no styles of its own.
 */
const WalletSummary: React.FC<WalletSummaryProps> = ({
	wallet,
	lastPayout,
	isLoading,
	onPayOut,
}) => {
	const available = Number(wallet.available_balance) || 0;
	const clearing = Number(wallet.locking_balance) || 0;
	const reserve = Number(wallet.reserve_balance) || 0;
	const minimum = Number(wallet.threshold) || 0;
	const withdrawalRule = wallet.withdrawal_setting?.[0];
	const freeWithdrawals = Number(withdrawalRule?.free_withdrawals) || 0;
	const freeLeft = Math.max(
		0,
		freeWithdrawals - (Number(wallet.free_withdrawal) || 0)
	);

	let balanceHint = __(
		'Nothing to pay out yet. Earnings move here once they clear.',
		'dc-woocommerce-multi-vendor'
	);
	if (available > 0 && minimum > available) {
		balanceHint = sprintf(
			/* translators: %s: minimum payout amount, e.g. "$50.00". */
			__('Below the %s payout minimum.', 'dc-woocommerce-multi-vendor'),
			formatCurrency(minimum)
		);
	} else if (available > 0) {
		balanceHint = __('Ready to pay out to this store.', 'dc-woocommerce-multi-vendor');
	}

	const payoutAmount = formatCurrency(Math.abs(Number(lastPayout?.debit) || 0));
	// The last payout has its own tile, unless the free withdrawals take that place.
	if (freeWithdrawals > 0 && lastPayout) {
		balanceHint += ` ${sprintf(
			/* translators: 1: last payout amount, 2: its date. */
			__('Last payout: %1$s on %2$s.', 'dc-woocommerce-multi-vendor'),
			payoutAmount,
			formatDate(lastPayout.created_at)
		)}`;
	}

	const figures = [
		{
			icon: 'clock',
			text: __('Clearing', 'dc-woocommerce-multi-vendor'),
			number: formatCurrency(clearing),
			desc: wallet.payment_schedules
				? sprintf(
						/* translators: %s: payout schedule, e.g. "weekly". */
						__('Released %s', 'dc-woocommerce-multi-vendor'),
						wallet.payment_schedules
					)
				: __('Released every hour', 'dc-woocommerce-multi-vendor'),
		},
		{
			icon: 'lock',
			text: __('Reserve', 'dc-woocommerce-multi-vendor'),
			number: reserve > 0 ? formatCurrency(reserve) : '—',
			desc:
				reserve > 0
					? __('Held back from every payout', 'dc-woocommerce-multi-vendor')
					: __('No reserve is held back', 'dc-woocommerce-multi-vendor'),
		},
		{
			icon: 'wallet-open',
			text: __('Payout minimum', 'dc-woocommerce-multi-vendor'),
			number: minimum > 0 ? formatCurrency(minimum) : '—',
			desc:
				minimum > 0
					? __('Smallest allowed withdrawal', 'dc-woocommerce-multi-vendor')
					: __('Any amount can be paid out', 'dc-woocommerce-multi-vendor'),
		},
		freeWithdrawals > 0
			? {
					icon: 'bank-payment',
					text: __('Free withdrawals left', 'dc-woocommerce-multi-vendor'),
					number: sprintf(
						/* translators: 1: free withdrawals left, 2: free withdrawals allowed. */
						__('%1$d of %2$d', 'dc-woocommerce-multi-vendor'),
						freeLeft,
						freeWithdrawals
					),
					desc: sprintf(
						/* translators: 1: fee percentage, 2: fixed fee amount. */
						__('Then %1$s%% + %2$s per withdrawal', 'dc-woocommerce-multi-vendor'),
						Number(withdrawalRule?.withdrawal_percentage) || 0,
						formatCurrency(Number(withdrawalRule?.withdrawal_fixed) || 0)
					),
				}
			: {
					icon: 'calendar',
					text: __('Last payout', 'dc-woocommerce-multi-vendor'),
					number: lastPayout ? payoutAmount : '—',
					desc: lastPayout
						? [
								formatDate(lastPayout.created_at),
								formatMethod(lastPayout.payment_method),
							]
								.filter(Boolean)
								.join(' · ')
						: __('No payouts to this store yet', 'dc-woocommerce-multi-vendor'),
				},
	];

	return (
		<>
			<CardComponent
				titleIcon="wallet"
				title={
					isLoading ? (
						<SkeletonComponent width={14} />
					) : (
						sprintf(
							/* translators: %s: amount the store can be paid now, e.g. "$120.00". */
							__('Available to pay out: %s', 'dc-woocommerce-multi-vendor'),
							formatCurrency(available)
						)
					)
				}
				desc={isLoading ? <SkeletonComponent width={14} /> : balanceHint}
				action={
					<ButtonInput
						buttons={[
							{
								icon: 'wallet',
								text: __('Pay out store', 'dc-woocommerce-multi-vendor'),
								color: 'secondary',
								disabled: isLoading || available <= 0,
								onClick: onPayOut,
							},
						]}
					/>
				}
			/>
			<AnalyticsComponent
				variant="kpi"
				cols={4}
				data={figures}
				isLoading={isLoading}
				ariaLabel={__('Wallet figures', 'dc-woocommerce-multi-vendor')}
			/>
		</>
	);
};

export default WalletSummary;
