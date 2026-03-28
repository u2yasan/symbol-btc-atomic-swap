import type { BitcoinRpcClient } from '../bitcoin/btc-rpc.js';
import { refundHtlc } from '../bitcoin/btc-refund.js';
import { isRefundEligible } from '../bitcoin/btc-watcher.js';
import { RetryableSwapError } from '../domain/errors.js';
import { transitionSwapRecord } from '../domain/swap.js';
import type { SwapRecord } from '../domain/types.js';
import type { Clock } from '../infra/clock.js';
import { createModuleLogger } from '../infra/logger.js';
import type { SwapStore } from '../infra/swap-store.js';
import { markSwapFailed } from './fail-swap.js';

export async function refundBtcSwap(
  swapId: string,
  store: SwapStore,
  rpcClient: BitcoinRpcClient,
  clock: Clock,
  runtimeBobWif?: string,
): Promise<SwapRecord> {
  let current = await store.load(swapId);
  const logger = createModuleLogger('app.refund-btc', swapId);

  try {
    const bobWif = runtimeBobWif ?? current.btcBobWif;
    if (!current.btcFundingTxId || !current.btcP2wshAddress || !current.btcRedeemScriptHex || !bobWif) {
      throw new Error('Swap record is missing BTC refund prerequisites');
    }

    const refundEligible = await isRefundEligible(rpcClient, current.btcRefundLocktime);
    if (!refundEligible) {
      throw new RetryableSwapError(
        'BTC_REFUND_NOT_YET_ELIGIBLE',
        `BTC refund is not yet eligible at locktime ${current.btcRefundLocktime}`,
      );
    }

    const txid = await refundHtlc(rpcClient, {
      bitcoinNetwork: current.btcNetwork,
      fundingTxId: current.btcFundingTxId,
      fundingAddress: current.btcP2wshAddress,
      redeemScriptHex: current.btcRedeemScriptHex,
      bobWif,
      bobPubKeyHex: current.btcBobPubKeyHex,
      refundLocktime: current.btcRefundLocktime,
    });

    current = transitionSwapRecord(
      current,
      'BTC_REFUND_BROADCAST',
      {
        btcRefundTxId: txid,
        error: undefined,
      },
      clock.now().toISOString(),
    );
    await store.save(current);
    logger.info({ event: 'btc_refund_broadcast', status: current.status, btcRefundTxId: current.btcRefundTxId });

    return current;
  } catch (error) {
    logger.error({ event: 'btc_refund_failed', error: error instanceof Error ? error.message : String(error) });
    await markSwapFailed(current, error, store, clock);
    throw error;
  }
}
