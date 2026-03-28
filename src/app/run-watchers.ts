import type { BitcoinRpcClient } from '../bitcoin/btc-rpc.js';
import { extractSecretFromTransaction, isTransactionConfirmed } from '../bitcoin/btc-watcher.js';
import type { SymbolWatcherClient } from '../symbol/symbol-watcher.js';
import {
  isSymbolLockExpired,
  isSymbolTransactionConfirmed,
} from '../symbol/symbol-watcher.js';
import { transitionSwapRecord } from '../domain/swap.js';
import type { SwapRecord } from '../domain/types.js';
import type { Clock } from '../infra/clock.js';
import { createModuleLogger } from '../infra/logger.js';
import type { SwapStore } from '../infra/swap-store.js';
import { markSwapFailed } from './fail-swap.js';
import { scrubSensitiveFields } from './sensitive-fields.js';
import type { Logger } from 'pino';

export interface RunWatchersOptions {
  swapId: string;
  btcMinConfirmations: number;
  symbolMinConfirmations: number;
}

export async function runWatchers(
  options: RunWatchersOptions,
  store: SwapStore,
  rpcClient: BitcoinRpcClient,
  symbolClient: SymbolWatcherClient,
  clock: Clock,
): Promise<SwapRecord> {
  let record = await store.load(options.swapId);
  const logger = createModuleLogger('app.run-watchers', options.swapId);
  try {
    record = await handleSymbolLockConfirmation(record, store, symbolClient, clock, logger, options.symbolMinConfirmations);
    record = await handleSymbolExpiration(record, store, symbolClient, clock, logger);
    record = await handleBtcFundingConfirmation(record, store, rpcClient, clock, logger, options.btcMinConfirmations);
    record = await handleBtcRedeemConfirmation(record, store, rpcClient, clock, logger, options.btcMinConfirmations);
    record = await handleBtcRefundConfirmation(record, store, rpcClient, clock, logger, options.btcMinConfirmations);
    record = await handleSymbolProofConfirmation(record, store, symbolClient, clock, logger, options.symbolMinConfirmations);

    return record;
  } catch (error) {
    logger.error({ event: 'watchers_failed', error: error instanceof Error ? error.message : String(error) });
    await markSwapFailed(record, error, store, clock);
    throw error;
  }
}

async function handleSymbolLockConfirmation(
  record: SwapRecord,
  store: SwapStore,
  symbolClient: SymbolWatcherClient,
  clock: Clock,
  logger: Logger,
  symbolMinConfirmations: number,
): Promise<SwapRecord> {
  if (record.status !== 'SYMBOL_LOCK_ANNOUNCED' || !record.symbolLockTxHash) {
    return record;
  }

  const confirmed = await isSymbolTransactionConfirmed(
    symbolClient,
    record.symbolLockTxHash,
    symbolMinConfirmations,
  );
  if (!confirmed.confirmed) {
    return record;
  }

  const nextRecord = transitionSwapRecord(
    record,
    'SYMBOL_LOCK_CONFIRMED',
    {
      symbolLockConfirmedHeight: confirmed.height,
      error: undefined,
    },
    clock.now().toISOString(),
  );
  await store.save(nextRecord);
  logger.info({ event: 'symbol_lock_confirmed', status: nextRecord.status, symbolLockConfirmedHeight: nextRecord.symbolLockConfirmedHeight });
  return nextRecord;
}

async function handleSymbolExpiration(
  record: SwapRecord,
  store: SwapStore,
  symbolClient: SymbolWatcherClient,
  clock: Clock,
  logger: Logger,
): Promise<SwapRecord> {
  if (record.status !== 'SYMBOL_LOCK_CONFIRMED' || !record.symbolLockConfirmedHeight) {
    return record;
  }

  const expired = await isSymbolLockExpired(
    symbolClient,
    record.symbolLockConfirmedHeight,
    record.symbolDurationBlocks,
  );
  if (!expired) {
    return record;
  }

  const nextRecord = transitionSwapRecord(
    record,
    'SYMBOL_EXPIRED',
    scrubSensitiveFields({
      error: undefined,
    }),
    clock.now().toISOString(),
  );
  await store.save(nextRecord);
  logger.info({ event: 'symbol_lock_expired', status: nextRecord.status });
  return nextRecord;
}

async function handleBtcFundingConfirmation(
  record: SwapRecord,
  store: SwapStore,
  rpcClient: BitcoinRpcClient,
  clock: Clock,
  logger: Logger,
  btcMinConfirmations: number,
): Promise<SwapRecord> {
  if (record.status !== 'BTC_HTLC_FUNDED' || !record.btcFundingTxId) {
    return record;
  }

  const confirmed = await isTransactionConfirmed(
    rpcClient,
    record.btcFundingTxId,
    btcMinConfirmations,
  );
  if (!confirmed) {
    return record;
  }

  const nextRecord = transitionSwapRecord(
    record,
    'BTC_HTLC_CONFIRMED',
    {
      error: undefined,
    },
    clock.now().toISOString(),
  );
  await store.save(nextRecord);
  logger.info({ event: 'btc_funding_confirmed', status: nextRecord.status, btcFundingTxId: nextRecord.btcFundingTxId });
  return nextRecord;
}

async function handleBtcRedeemConfirmation(
  record: SwapRecord,
  store: SwapStore,
  rpcClient: BitcoinRpcClient,
  clock: Clock,
  logger: Logger,
  btcMinConfirmations: number,
): Promise<SwapRecord> {
  if (record.status !== 'BTC_REDEEM_BROADCAST' || !record.btcRedeemTxId) {
    return record;
  }

  const confirmed = await isTransactionConfirmed(
    rpcClient,
    record.btcRedeemTxId,
    btcMinConfirmations,
  );
  if (!confirmed) {
    return record;
  }

  const secretHex = await extractSecretFromTransaction(rpcClient, record.btcRedeemTxId);
  const nextRecord = transitionSwapRecord(
    record,
    'BTC_REDEEM_CONFIRMED',
    {
      secretHex,
      error: undefined,
    },
    clock.now().toISOString(),
  );
  await store.save(nextRecord);
  logger.info({ event: 'btc_redeem_confirmed', status: nextRecord.status, btcRedeemTxId: nextRecord.btcRedeemTxId });
  return nextRecord;
}

async function handleBtcRefundConfirmation(
  record: SwapRecord,
  store: SwapStore,
  rpcClient: BitcoinRpcClient,
  clock: Clock,
  logger: Logger,
  btcMinConfirmations: number,
): Promise<SwapRecord> {
  if (record.status !== 'BTC_REFUND_BROADCAST' || !record.btcRefundTxId) {
    return record;
  }

  const confirmed = await isTransactionConfirmed(
    rpcClient,
    record.btcRefundTxId,
    btcMinConfirmations,
  );
  if (!confirmed) {
    return record;
  }

  const nextRecord = transitionSwapRecord(
    record,
    'BTC_REFUND_CONFIRMED',
    scrubSensitiveFields({
      error: undefined,
    }),
    clock.now().toISOString(),
  );
  await store.save(nextRecord);
  logger.info({ event: 'btc_refund_confirmed', status: nextRecord.status, btcRefundTxId: nextRecord.btcRefundTxId });
  return nextRecord;
}

async function handleSymbolProofConfirmation(
  record: SwapRecord,
  store: SwapStore,
  symbolClient: SymbolWatcherClient,
  clock: Clock,
  logger: Logger,
  symbolMinConfirmations: number,
): Promise<SwapRecord> {
  if (record.status !== 'SYMBOL_PROOF_ANNOUNCED' || !record.symbolProofTxHash) {
    return record;
  }

  const confirmed = await isSymbolTransactionConfirmed(
    symbolClient,
    record.symbolProofTxHash,
    symbolMinConfirmations,
  );
  if (!confirmed.confirmed) {
    return record;
  }

  const confirmedRecord = transitionSwapRecord(
    record,
    'SYMBOL_PROOF_CONFIRMED',
    {
      symbolProofConfirmedHeight: confirmed.height,
      error: undefined,
    },
    clock.now().toISOString(),
  );
  await store.save(confirmedRecord);
  logger.info({ event: 'symbol_proof_confirmed', status: confirmedRecord.status, symbolProofConfirmedHeight: confirmedRecord.symbolProofConfirmedHeight });

  const completedRecord = transitionSwapRecord(
    confirmedRecord,
    'COMPLETED',
    scrubSensitiveFields({
      error: undefined,
    }),
    clock.now().toISOString(),
  );
  await store.save(completedRecord);
  logger.info({ event: 'swap_completed', status: completedRecord.status });
  return completedRecord;
}
