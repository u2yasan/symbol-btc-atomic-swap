import type { SwapRecord } from '../domain/types.js';

export function presentSwapRecord(record: SwapRecord): Record<string, unknown> {
  return {
    swapId: record.swapId,
    status: record.status,
    secretHashHex: record.secretHashHex,
    symbolNodeUrl: record.symbolNodeUrl,
    symbolNetworkType: record.symbolNetworkType,
    symbolGenerationHash: record.symbolGenerationHash,
    symbolEpochAdjustment: record.symbolEpochAdjustment,
    symbolRecipientAddress: record.symbolRecipientAddress,
    symbolMosaicIdHex: record.symbolMosaicIdHex,
    symbolAmountRelative: record.symbolAmountRelative,
    symbolDurationBlocks: record.symbolDurationBlocks,
    symbolLockTxHash: record.symbolLockTxHash,
    symbolProofTxHash: record.symbolProofTxHash,
    symbolLockConfirmedHeight: record.symbolLockConfirmedHeight,
    symbolProofConfirmedHeight: record.symbolProofConfirmedHeight,
    btcRpcUrl: record.btcRpcUrl,
    btcNetwork: record.btcNetwork,
    btcWalletName: record.btcWalletName,
    btcAmountSats: record.btcAmountSats,
    btcRefundLocktime: record.btcRefundLocktime,
    btcAlicePubKeyHex: record.btcAlicePubKeyHex,
    btcBobPubKeyHex: record.btcBobPubKeyHex,
    btcRedeemScriptHex: record.btcRedeemScriptHex,
    btcP2wshAddress: record.btcP2wshAddress,
    btcFundingTxId: record.btcFundingTxId,
    btcRedeemTxId: record.btcRedeemTxId,
    btcRefundTxId: record.btcRefundTxId,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    error: record.error,
  };
}

export function presentCreateResult(record: SwapRecord, path: string): Record<string, unknown> {
  return {
    swapId: record.swapId,
    status: record.status,
    secretHashHex: record.secretHashHex,
    path,
  };
}

export function presentSymbolLockResult(record: SwapRecord): Record<string, unknown> {
  return {
    swapId: record.swapId,
    status: record.status,
    symbolLockTxHash: record.symbolLockTxHash,
  };
}

export function presentBtcFundResult(record: SwapRecord): Record<string, unknown> {
  return {
    swapId: record.swapId,
    status: record.status,
    btcFundingTxId: record.btcFundingTxId,
    btcP2wshAddress: record.btcP2wshAddress,
  };
}

export function presentBtcRedeemResult(record: SwapRecord): Record<string, unknown> {
  return {
    swapId: record.swapId,
    status: record.status,
    btcRedeemTxId: record.btcRedeemTxId,
  };
}

export function presentBtcRefundResult(record: SwapRecord): Record<string, unknown> {
  return {
    swapId: record.swapId,
    status: record.status,
    btcRefundTxId: record.btcRefundTxId,
  };
}

export function presentSymbolProofResult(record: SwapRecord): Record<string, unknown> {
  return {
    swapId: record.swapId,
    status: record.status,
    symbolProofTxHash: record.symbolProofTxHash,
  };
}
