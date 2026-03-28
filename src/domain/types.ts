import { z } from 'zod';
import {
  bitcoinNetworkSchema,
  compressedPubKeyHexSchema,
  evenLengthHexSchema,
  mosaicIdHexSchema,
  normalizedGenerationHashHexSchema,
  normalizedPrivateKeyHexSchema,
  persistedErrorSchema,
  positiveIntegerStringSchema,
  secretHexSchema,
  hash256HexSchema,
  symbolAddressSchema,
  txHashHexSchema,
  wifSchema,
} from './validators.js';

export const swapStatuses = [
  'INIT',
  'SYMBOL_LOCK_BUILT',
  'SYMBOL_LOCK_ANNOUNCED',
  'SYMBOL_LOCK_CONFIRMED',
  'BTC_HTLC_BUILT',
  'BTC_HTLC_FUNDED',
  'BTC_HTLC_CONFIRMED',
  'BTC_REDEEM_BROADCAST',
  'BTC_REDEEM_CONFIRMED',
  'SYMBOL_PROOF_ANNOUNCED',
  'SYMBOL_PROOF_CONFIRMED',
  'COMPLETED',
  'BTC_REFUND_BROADCAST',
  'BTC_REFUND_CONFIRMED',
  'SYMBOL_EXPIRED',
  'FAILED',
] as const;

export type SwapStatus = (typeof swapStatuses)[number];

export const swapStatusSchema = z.enum(swapStatuses);

export const swapRecordSchema = z.object({
  swapId: z.string().min(1),
  status: swapStatusSchema,
  secretHex: secretHexSchema.optional(),
  secretHashHex: hash256HexSchema,
  symbolNodeUrl: z.string().url(),
  symbolNetworkType: z.number().int().nonnegative(),
  symbolGenerationHash: normalizedGenerationHashHexSchema,
  symbolEpochAdjustment: z.number().int().nonnegative(),
  symbolSenderPrivateKey: normalizedPrivateKeyHexSchema.optional(),
  symbolRecipientAddress: symbolAddressSchema,
  symbolMosaicIdHex: mosaicIdHexSchema,
  symbolAmountRelative: positiveIntegerStringSchema,
  symbolDurationBlocks: z.number().int().positive(),
  symbolLockTxHash: txHashHexSchema.optional(),
  symbolProofTxHash: txHashHexSchema.optional(),
  symbolLockConfirmedHeight: z.number().int().positive().optional(),
  symbolProofConfirmedHeight: z.number().int().positive().optional(),
  btcRpcUrl: z.string().url(),
  btcNetwork: bitcoinNetworkSchema,
  btcWalletName: z.string().min(1),
  btcAmountSats: z.number().int().positive(),
  btcRefundLocktime: z.number().int().nonnegative(),
  btcAlicePubKeyHex: compressedPubKeyHexSchema,
  btcBobPubKeyHex: compressedPubKeyHexSchema,
  btcAliceWif: wifSchema.optional(),
  btcBobWif: wifSchema.optional(),
  btcRedeemScriptHex: evenLengthHexSchema.optional(),
  btcP2wshAddress: z.string().min(1).optional(),
  btcFundingTxId: txHashHexSchema.optional(),
  btcRedeemTxId: txHashHexSchema.optional(),
  btcRefundTxId: txHashHexSchema.optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  error: persistedErrorSchema.optional(),
});

export type SwapRecord = z.infer<typeof swapRecordSchema>;
