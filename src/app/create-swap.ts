import crypto from 'node:crypto';

import {
  DEFAULT_BTC_REFUND_LOCKTIME,
  DEFAULT_SYMBOL_DURATION_BLOCKS,
  DEFAULT_SYMBOL_MOSAIC_ID_HEX,
} from '../config/constants.js';
import type { CreateSwapEnv } from '../config/env.js';
import { generateSwapId, validateSwapRecord } from '../domain/swap.js';
import type { SwapRecord } from '../domain/types.js';
import type { Clock } from '../infra/clock.js';
import type { SwapStore } from '../infra/swap-store.js';
import { hash256Hex } from '../symbol/symbol-encoder.js';

export interface CreateSwapInput {
  symbolAmountRelative: string;
  btcAmountSats: number;
  symbolRecipientAddress?: string;
  btcAlicePubKeyHex?: string;
  btcBobPubKeyHex?: string;
  symbolMosaicIdHex?: string;
  symbolDurationBlocks?: number;
  btcRefundLocktime?: number;
}

export async function createSwap(
  input: CreateSwapInput,
  env: CreateSwapEnv,
  store: SwapStore,
  clock: Clock,
): Promise<SwapRecord> {
  const nowIso = clock.now().toISOString();
  const secretHex = crypto.randomBytes(32).toString('hex');

  const record = validateSwapRecord({
    swapId: generateSwapId(),
    status: 'INIT',
    secretHex,
    secretHashHex: hash256Hex(secretHex),
    symbolNodeUrl: env.SYMBOL_NODE_URL,
    symbolNetworkType: env.SYMBOL_NETWORK_TYPE,
    symbolGenerationHash: env.SYMBOL_GENERATION_HASH,
    symbolEpochAdjustment: env.SYMBOL_EPOCH_ADJUSTMENT,
    symbolRecipientAddress: input.symbolRecipientAddress ?? env.BOB_SYMBOL_ADDRESS,
    symbolMosaicIdHex: input.symbolMosaicIdHex ?? DEFAULT_SYMBOL_MOSAIC_ID_HEX,
    symbolAmountRelative: input.symbolAmountRelative,
    symbolDurationBlocks: input.symbolDurationBlocks ?? DEFAULT_SYMBOL_DURATION_BLOCKS,
    btcRpcUrl: env.BTC_RPC_URL,
    btcNetwork: env.BTC_NETWORK,
    btcWalletName: env.BTC_WALLET_NAME,
    btcAmountSats: input.btcAmountSats,
    btcRefundLocktime: input.btcRefundLocktime ?? DEFAULT_BTC_REFUND_LOCKTIME,
    btcAlicePubKeyHex: input.btcAlicePubKeyHex ?? env.BTC_ALICE_PUBKEY_HEX.toLowerCase(),
    btcBobPubKeyHex: input.btcBobPubKeyHex ?? env.BTC_BOB_PUBKEY_HEX.toLowerCase(),
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  await store.save(record);
  return record;
}
