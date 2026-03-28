import type { SwapRecord } from '../domain/types.js';

export function summarizeSwapRecord(record: SwapRecord): Record<string, unknown> {
  return {
    swapId: record.swapId,
    status: record.status,
    symbolAmountRelative: record.symbolAmountRelative,
    btcAmountSats: record.btcAmountSats,
    secretHashHex: record.secretHashHex,
    symbolLockTxHash: record.symbolLockTxHash,
    btcP2wshAddress: record.btcP2wshAddress,
    btcFundingTxId: record.btcFundingTxId,
    btcRedeemTxId: record.btcRedeemTxId,
    btcRefundTxId: record.btcRefundTxId,
    symbolProofTxHash: record.symbolProofTxHash,
    updatedAt: record.updatedAt,
    error: record.error,
  };
}
