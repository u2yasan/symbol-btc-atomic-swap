import { ZodError } from 'zod';

import {
  loadBitcoinRedeemEnv,
  loadBitcoinRefundEnv,
  loadBitcoinRpcEnv,
  loadCreateSwapEnv,
  loadEnv,
  loadRealE2EEnv,
  loadStoreEnv,
  loadSymbolSigningEnv,
  loadTestnetManualEnv,
  loadWatchEnv,
} from '../../config/env.js';
import { parseFlagArgs, requireStringArg } from '../args.js';
import { CliUsageError } from '../error.js';
import { writeCommandResult } from '../output.js';

const envTargets = {
  create: {
    keys: [
      'SYMBOL_NODE_URL',
      'SYMBOL_GENERATION_HASH',
      'SYMBOL_EPOCH_ADJUSTMENT',
      'SYMBOL_NETWORK_TYPE',
      'BOB_SYMBOL_ADDRESS',
      'BTC_NETWORK',
      'BTC_RPC_URL',
      'BTC_WALLET_NAME',
      'BTC_ALICE_PUBKEY_HEX',
      'BTC_BOB_PUBKEY_HEX',
      'SWAP_DATA_DIR',
    ],
    load: loadCreateSwapEnv,
  },
  status: {
    keys: ['SWAP_DATA_DIR'],
    load: loadStoreEnv,
  },
  watch: {
    keys: ['BTC_RPC_USER', 'BTC_RPC_PASSWORD', 'BTC_MIN_CONFIRMATIONS', 'SYMBOL_MIN_CONFIRMATIONS', 'SWAP_DATA_DIR'],
    load: loadWatchEnv,
  },
  'btc-fund': {
    keys: ['BTC_RPC_USER', 'BTC_RPC_PASSWORD', 'SWAP_DATA_DIR'],
    load: loadBitcoinRpcEnv,
  },
  'btc-redeem': {
    keys: ['BTC_RPC_USER', 'BTC_RPC_PASSWORD', 'BTC_ALICE_WIF', 'SWAP_DATA_DIR'],
    load: loadBitcoinRedeemEnv,
  },
  'btc-refund': {
    keys: ['BTC_RPC_USER', 'BTC_RPC_PASSWORD', 'BTC_BOB_WIF', 'SWAP_DATA_DIR'],
    load: loadBitcoinRefundEnv,
  },
  'symbol-lock': {
    keys: ['ALICE_SYMBOL_PRIVATE_KEY', 'SWAP_DATA_DIR'],
    load: loadSymbolSigningEnv,
  },
  'symbol-proof': {
    keys: ['ALICE_SYMBOL_PRIVATE_KEY', 'SWAP_DATA_DIR'],
    load: loadSymbolSigningEnv,
  },
  'real-e2e': {
    keys: [
      'SYMBOL_NODE_URL',
      'SYMBOL_GENERATION_HASH',
      'SYMBOL_EPOCH_ADJUSTMENT',
      'SYMBOL_NETWORK_TYPE',
      'ALICE_SYMBOL_PRIVATE_KEY',
      'BOB_SYMBOL_ADDRESS',
      'BTC_NETWORK',
      'BTC_RPC_URL',
      'BTC_RPC_USER',
      'BTC_RPC_PASSWORD',
      'BTC_WALLET_NAME',
      'BTC_ALICE_WIF',
      'BTC_BOB_WIF',
      'BTC_ALICE_PUBKEY_HEX',
      'BTC_BOB_PUBKEY_HEX',
      'BTC_MIN_CONFIRMATIONS',
      'SYMBOL_MIN_CONFIRMATIONS',
      'SWAP_DATA_DIR',
      'LOG_LEVEL',
    ],
    load: loadRealE2EEnv,
  },
  'testnet-manual': {
    keys: [
      'SYMBOL_NODE_URL',
      'SYMBOL_GENERATION_HASH',
      'SYMBOL_EPOCH_ADJUSTMENT',
      'SYMBOL_NETWORK_TYPE',
      'ALICE_SYMBOL_PRIVATE_KEY',
      'BOB_SYMBOL_ADDRESS',
      'BTC_NETWORK',
      'BTC_RPC_URL',
      'BTC_RPC_USER',
      'BTC_RPC_PASSWORD',
      'BTC_WALLET_NAME',
      'BTC_ALICE_WIF',
      'BTC_BOB_WIF',
      'BTC_ALICE_PUBKEY_HEX',
      'BTC_BOB_PUBKEY_HEX',
      'BTC_MIN_CONFIRMATIONS',
      'SYMBOL_MIN_CONFIRMATIONS',
      'SWAP_DATA_DIR',
      'LOG_LEVEL',
    ],
    load: loadTestnetManualEnv,
  },
} as const;

type EnvTarget = keyof typeof envTargets;

export async function runCheckEnvCommand(args: string[]): Promise<void> {
  const parsedArgs = parseFlagArgs(args);
  const target = requireEnvTarget(requireStringArg(parsedArgs, 'for'));
  try {
    envTargets[target].load(process.env);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new CliUsageError('INVALID_ENV', formatEnvValidationError(target, error));
    }

    throw error;
  }

  writeCommandResult('check-env', {
    target,
    valid: true,
    requiredKeys: envTargets[target].keys,
  });
}

function requireEnvTarget(value: string): EnvTarget {
  if (value in envTargets) {
    return value as EnvTarget;
  }

  throw new CliUsageError(
    'INVALID_ARGUMENT',
    `--for must be one of: ${Object.keys(envTargets).join(', ')}`,
  );
}

export function formatEnvValidationError(target: EnvTarget, error: ZodError): string {
  const missingFields = error.issues
    .filter((issue) => issue.code === 'invalid_type' && issue.received === 'undefined')
    .map((issue) => issue.path.join('.') || '<root>');
  const invalidFields = error.issues
    .filter((issue) => !(issue.code === 'invalid_type' && issue.received === 'undefined'))
    .map((issue) => issue.path.join('.') || '<root>');

  const parts = [`Invalid environment for target: ${target}`];
  if (missingFields.length > 0) {
    parts.push(`missing: ${missingFields.join(', ')}`);
  }
  if (invalidFields.length > 0) {
    parts.push(`invalid: ${invalidFields.join(', ')}`);
  }

  return parts.join('; ');
}
