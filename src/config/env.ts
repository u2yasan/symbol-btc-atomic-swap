import dotenv from 'dotenv';
import { z } from 'zod';
import {
  bitcoinNetworkSchema,
  normalizedCompressedPubKeyHexSchema,
  normalizedGenerationHashHexSchema,
  normalizedPrivateKeyHexSchema,
  normalizedSymbolAddressSchema,
  wifSchema,
} from '../domain/validators.js';

dotenv.config();

const envSchema = z.object({
  SYMBOL_NODE_URL: z.string().url(),
  SYMBOL_GENERATION_HASH: normalizedGenerationHashHexSchema,
  SYMBOL_EPOCH_ADJUSTMENT: z.coerce.number().int().nonnegative(),
  SYMBOL_NETWORK_TYPE: z.coerce.number().int().nonnegative(),
  ALICE_SYMBOL_PRIVATE_KEY: normalizedPrivateKeyHexSchema,
  BOB_SYMBOL_ADDRESS: normalizedSymbolAddressSchema,
  BTC_NETWORK: bitcoinNetworkSchema.default('regtest'),
  BTC_RPC_URL: z.string().url(),
  BTC_RPC_USER: z.string().min(1),
  BTC_RPC_PASSWORD: z.string().min(1),
  BTC_WALLET_NAME: z.string().min(1),
  BTC_ALICE_WIF: wifSchema,
  BTC_BOB_WIF: wifSchema,
  BTC_ALICE_PUBKEY_HEX: normalizedCompressedPubKeyHexSchema,
  BTC_BOB_PUBKEY_HEX: normalizedCompressedPubKeyHexSchema,
  BTC_MIN_CONFIRMATIONS: z.coerce.number().int().positive().default(1),
  SYMBOL_MIN_CONFIRMATIONS: z.coerce.number().int().positive().default(1),
  SWAP_DATA_DIR: z.string().min(1).default('./data'),
  LOG_LEVEL: z.string().min(1).default('info'),
});

const storeEnvSchema = z.object({
  SWAP_DATA_DIR: z.string().min(1).default('./data'),
});

const watchEnvSchema = z.object({
  BTC_RPC_USER: z.string().min(1),
  BTC_RPC_PASSWORD: z.string().min(1),
  BTC_MIN_CONFIRMATIONS: z.coerce.number().int().positive().default(1),
  SYMBOL_MIN_CONFIRMATIONS: z.coerce.number().int().positive().default(1),
  SWAP_DATA_DIR: z.string().min(1).default('./data'),
});

const bitcoinRpcEnvSchema = z.object({
  BTC_RPC_USER: z.string().min(1),
  BTC_RPC_PASSWORD: z.string().min(1),
  SWAP_DATA_DIR: z.string().min(1).default('./data'),
});

const bitcoinRedeemEnvSchema = bitcoinRpcEnvSchema.extend({
  BTC_ALICE_WIF: wifSchema,
});

const bitcoinRefundEnvSchema = bitcoinRpcEnvSchema.extend({
  BTC_BOB_WIF: wifSchema,
});

const symbolSigningEnvSchema = z.object({
  ALICE_SYMBOL_PRIVATE_KEY: normalizedPrivateKeyHexSchema,
  SWAP_DATA_DIR: z.string().min(1).default('./data'),
});

const createSwapEnvSchema = z.object({
  SYMBOL_NODE_URL: z.string().url(),
  SYMBOL_GENERATION_HASH: normalizedGenerationHashHexSchema,
  SYMBOL_EPOCH_ADJUSTMENT: z.coerce.number().int().nonnegative(),
  SYMBOL_NETWORK_TYPE: z.coerce.number().int().nonnegative(),
  BOB_SYMBOL_ADDRESS: normalizedSymbolAddressSchema,
  BTC_NETWORK: bitcoinNetworkSchema.default('regtest'),
  BTC_RPC_URL: z.string().url(),
  BTC_WALLET_NAME: z.string().min(1),
  BTC_ALICE_PUBKEY_HEX: normalizedCompressedPubKeyHexSchema,
  BTC_BOB_PUBKEY_HEX: normalizedCompressedPubKeyHexSchema,
  SWAP_DATA_DIR: z.string().min(1).default('./data'),
});

const realE2EEnvSchema = envSchema.extend({
  BTC_NETWORK: z.literal('regtest'),
});

const testnetManualEnvSchema = envSchema.extend({
  BTC_NETWORK: z.literal('testnet'),
});

export type Env = z.infer<typeof envSchema>;
export type StoreEnv = z.infer<typeof storeEnvSchema>;
export type WatchEnv = z.infer<typeof watchEnvSchema>;
export type BitcoinRpcEnv = z.infer<typeof bitcoinRpcEnvSchema>;
export type BitcoinRedeemEnv = z.infer<typeof bitcoinRedeemEnvSchema>;
export type BitcoinRefundEnv = z.infer<typeof bitcoinRefundEnvSchema>;
export type SymbolSigningEnv = z.infer<typeof symbolSigningEnvSchema>;
export type CreateSwapEnv = z.infer<typeof createSwapEnvSchema>;
export type RealE2EEnv = z.infer<typeof realE2EEnvSchema>;
export type TestnetManualEnv = z.infer<typeof testnetManualEnvSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(source);
}

export function loadStoreEnv(source: NodeJS.ProcessEnv = process.env): StoreEnv {
  return storeEnvSchema.parse(source);
}

export function loadWatchEnv(source: NodeJS.ProcessEnv = process.env): WatchEnv {
  return watchEnvSchema.parse(source);
}

export function loadBitcoinRpcEnv(source: NodeJS.ProcessEnv = process.env): BitcoinRpcEnv {
  return bitcoinRpcEnvSchema.parse(source);
}

export function loadBitcoinRedeemEnv(source: NodeJS.ProcessEnv = process.env): BitcoinRedeemEnv {
  return bitcoinRedeemEnvSchema.parse(source);
}

export function loadBitcoinRefundEnv(source: NodeJS.ProcessEnv = process.env): BitcoinRefundEnv {
  return bitcoinRefundEnvSchema.parse(source);
}

export function loadSymbolSigningEnv(source: NodeJS.ProcessEnv = process.env): SymbolSigningEnv {
  return symbolSigningEnvSchema.parse(source);
}

export function loadCreateSwapEnv(source: NodeJS.ProcessEnv = process.env): CreateSwapEnv {
  return createSwapEnvSchema.parse(source);
}

export function loadRealE2EEnv(source: NodeJS.ProcessEnv = process.env): RealE2EEnv {
  return realE2EEnvSchema.parse(source);
}

export function loadTestnetManualEnv(source: NodeJS.ProcessEnv = process.env): TestnetManualEnv {
  return testnetManualEnvSchema.parse(source);
}
