export {
  buildHtlc,
  type BuildHtlcParams,
  type BuiltHtlc,
} from './bitcoin/btc-htlc.js';
export { fundHtlcAddress } from './bitcoin/btc-funding.js';
export {
  BitcoinRpcHttpClient,
  type BitcoinRawTransaction,
  type BitcoinRawTransactionInput,
  type BitcoinRpcClient,
  type BitcoinRpcConfig,
} from './bitcoin/btc-rpc.js';
export {
  extractSecretFromTransaction,
  extractSecretFromWitness,
  isRefundEligible,
  isTransactionConfirmed,
} from './bitcoin/btc-watcher.js';
export {
  buildRedeemTransactionHex,
  redeemHtlc,
  type RedeemHtlcParams,
} from './bitcoin/btc-redeem.js';
export {
  buildRefundTransactionHex,
  refundHtlc,
  type RefundHtlcParams,
} from './bitcoin/btc-refund.js';
export {
  createSignedSpendPsbt,
  findOutputByAddress,
  witnessStackToScriptWitness,
  type SpendContext,
} from './bitcoin/btc-spend.js';
export { createSwap, type CreateSwapInput } from './app/create-swap.js';
export { fundBtcSwap } from './app/fund-btc.js';
export { redeemBtcSwap } from './app/redeem-btc.js';
export { refundBtcSwap } from './app/refund-btc.js';
export { runWatchers, type RunWatchersOptions } from './app/run-watchers.js';
export { lockSymbolSwap } from './app/lock-symbol.js';
export { proveSymbolSwap } from './app/prove-symbol.js';
export { markSwapFailed, toErrorMessage } from './app/fail-swap.js';
export { loadEnv, type Env } from './config/env.js';
export { canTransition, assertTransition } from './domain/state-machine.js';
export { validateSwapRecord, transitionSwapRecord } from './domain/swap.js';
export { type SwapRecord, type SwapStatus } from './domain/types.js';
export {
  hash256Hex,
  normalizeHex,
  validateSecretHashHex,
  validateSecretHex,
} from './symbol/symbol-encoder.js';
export {
  announceSymbolTransaction,
  createSymbolAccount,
  createSymbolFacade,
  createSymbolNetwork,
  signSymbolTransaction,
  type SignedSymbolTransaction,
  type SymbolAccountConfig,
  type SymbolChainConfig,
} from './symbol/symbol-client.js';
export {
  announceSecretLockTransaction,
  buildSecretLockTransaction,
  type BuildSecretLockParams,
} from './symbol/symbol-secret-lock.js';
export {
  announceSecretProofTransaction,
  buildSecretProofTransaction,
  type BuildSecretProofParams,
} from './symbol/symbol-secret-proof.js';
export {
  SymbolHttpWatcherClient,
  isSymbolLockExpired,
  isSymbolTransactionConfirmed,
  type SymbolWatcherClient,
} from './symbol/symbol-watcher.js';
