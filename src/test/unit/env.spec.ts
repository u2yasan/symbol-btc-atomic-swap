import assert from 'node:assert/strict';
import test from 'node:test';

import {
  loadCreateSwapEnv,
  loadBitcoinRedeemEnv,
  loadBitcoinRefundEnv,
  loadBitcoinRpcEnv,
  loadRealE2EEnv,
  loadStoreEnv,
  loadSymbolSigningEnv,
  loadTestnetManualEnv,
  loadWatchEnv,
} from '../../config/env.js';

test('loadStoreEnv only requires swap data directory and applies its default', () => {
  assert.deepEqual(loadStoreEnv({}), {
    SWAP_DATA_DIR: './data',
  });

  assert.deepEqual(loadStoreEnv({ SWAP_DATA_DIR: '/tmp/swaps' }), {
    SWAP_DATA_DIR: '/tmp/swaps',
  });
});

test('loadWatchEnv only requires watcher dependencies and applies defaults', () => {
  assert.deepEqual(
    loadWatchEnv({
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
    }),
    {
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
      BTC_MIN_CONFIRMATIONS: 1,
      SYMBOL_MIN_CONFIRMATIONS: 1,
      SWAP_DATA_DIR: './data',
    },
  );

  assert.deepEqual(
    loadWatchEnv({
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
      BTC_MIN_CONFIRMATIONS: '2',
      SYMBOL_MIN_CONFIRMATIONS: '3',
      SWAP_DATA_DIR: '/tmp/swaps',
    }),
    {
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
      BTC_MIN_CONFIRMATIONS: 2,
      SYMBOL_MIN_CONFIRMATIONS: 3,
      SWAP_DATA_DIR: '/tmp/swaps',
    },
  );
});

test('loadBitcoinRpcEnv only requires RPC auth and store dir', () => {
  assert.deepEqual(
    loadBitcoinRpcEnv({
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
    }),
    {
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
      SWAP_DATA_DIR: './data',
    },
  );
});

test('loadBitcoinRedeemEnv requires Alice WIF in addition to RPC auth', () => {
  assert.deepEqual(
    loadBitcoinRedeemEnv({
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
      BTC_ALICE_WIF: `c${'1'.repeat(51)}`,
    }),
    {
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
      BTC_ALICE_WIF: `c${'1'.repeat(51)}`,
      SWAP_DATA_DIR: './data',
    },
  );
});

test('loadBitcoinRefundEnv requires Bob WIF in addition to RPC auth', () => {
  assert.deepEqual(
    loadBitcoinRefundEnv({
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
      BTC_BOB_WIF: `c${'2'.repeat(51)}`,
    }),
    {
      BTC_RPC_USER: 'rpcuser',
      BTC_RPC_PASSWORD: 'rpcpassword',
      BTC_BOB_WIF: `c${'2'.repeat(51)}`,
      SWAP_DATA_DIR: './data',
    },
  );
});

test('loadSymbolSigningEnv only requires the Symbol signing key and store dir', () => {
  assert.deepEqual(
    loadSymbolSigningEnv({
      ALICE_SYMBOL_PRIVATE_KEY: 'AA'.repeat(32),
    }),
    {
      ALICE_SYMBOL_PRIVATE_KEY: 'aa'.repeat(32),
      SWAP_DATA_DIR: './data',
    },
  );
});

test('loadSymbolSigningEnv rejects malformed Symbol private keys', () => {
  assert.throws(() => loadSymbolSigningEnv({
    ALICE_SYMBOL_PRIVATE_KEY: 'bad-key',
  }));
});

test('loadCreateSwapEnv only requires persisted swap configuration inputs', () => {
  assert.deepEqual(
    loadCreateSwapEnv({
      SYMBOL_NODE_URL: 'http://localhost:3000',
      SYMBOL_GENERATION_HASH: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
      SYMBOL_EPOCH_ADJUSTMENT: '1615853185',
      SYMBOL_NETWORK_TYPE: '152',
      BOB_SYMBOL_ADDRESS: 'tcwyxkvybmo4nbcuf3axkjmxcgvsyqos7zg2tli',
      BTC_NETWORK: 'testnet',
      BTC_RPC_URL: 'http://127.0.0.1:18443',
      BTC_WALLET_NAME: 'swapbob',
      BTC_ALICE_PUBKEY_HEX: '0279BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798',
      BTC_BOB_PUBKEY_HEX: '02F9308A019258C31049344F85F89D5229B531C845836F99B08601F113BCE036F9',
    }),
    {
      SYMBOL_NODE_URL: 'http://localhost:3000',
      SYMBOL_GENERATION_HASH: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
      SYMBOL_EPOCH_ADJUSTMENT: 1615853185,
      SYMBOL_NETWORK_TYPE: 152,
      BOB_SYMBOL_ADDRESS: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
      BTC_NETWORK: 'testnet',
      BTC_RPC_URL: 'http://127.0.0.1:18443',
      BTC_WALLET_NAME: 'swapbob',
      BTC_ALICE_PUBKEY_HEX: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
      BTC_BOB_PUBKEY_HEX: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
      SWAP_DATA_DIR: './data',
    },
  );
});

test('loadCreateSwapEnv rejects invalid Symbol address and uncompressed pubkeys', () => {
  assert.throws(() => loadCreateSwapEnv({
    SYMBOL_NODE_URL: 'http://localhost:3000',
    SYMBOL_GENERATION_HASH: 'bad-hash',
    SYMBOL_EPOCH_ADJUSTMENT: '1615853185',
    SYMBOL_NETWORK_TYPE: '152',
    BOB_SYMBOL_ADDRESS: 'bad-address',
    BTC_NETWORK: 'regtest',
    BTC_RPC_URL: 'http://127.0.0.1:18443',
    BTC_WALLET_NAME: 'swapbob',
    BTC_ALICE_PUBKEY_HEX: '04' + 'aa'.repeat(64),
    BTC_BOB_PUBKEY_HEX: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
  }));
});

test('loadRealE2EEnv requires BTC_NETWORK=regtest', () => {
  assert.throws(() => loadRealE2EEnv({
    SYMBOL_NODE_URL: 'http://localhost:3000',
    SYMBOL_GENERATION_HASH: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
    SYMBOL_EPOCH_ADJUSTMENT: '1615853185',
    SYMBOL_NETWORK_TYPE: '152',
    ALICE_SYMBOL_PRIVATE_KEY: 'aa'.repeat(32),
    BOB_SYMBOL_ADDRESS: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    BTC_NETWORK: 'testnet',
    BTC_RPC_URL: 'http://127.0.0.1:18332',
    BTC_RPC_USER: 'bitcoin',
    BTC_RPC_PASSWORD: 'bitcoin',
    BTC_WALLET_NAME: 'swapbob',
    BTC_ALICE_WIF: `c${'1'.repeat(51)}`,
    BTC_BOB_WIF: `c${'2'.repeat(51)}`,
    BTC_ALICE_PUBKEY_HEX: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
    BTC_BOB_PUBKEY_HEX: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
  }));
});

test('loadTestnetManualEnv requires BTC_NETWORK=testnet', () => {
  assert.throws(() => loadTestnetManualEnv({
    SYMBOL_NODE_URL: 'http://localhost:3000',
    SYMBOL_GENERATION_HASH: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
    SYMBOL_EPOCH_ADJUSTMENT: '1615853185',
    SYMBOL_NETWORK_TYPE: '152',
    ALICE_SYMBOL_PRIVATE_KEY: 'aa'.repeat(32),
    BOB_SYMBOL_ADDRESS: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    BTC_NETWORK: 'regtest',
    BTC_RPC_URL: 'http://127.0.0.1:18443',
    BTC_RPC_USER: 'bitcoin',
    BTC_RPC_PASSWORD: 'bitcoin',
    BTC_WALLET_NAME: 'swapbob',
    BTC_ALICE_WIF: `c${'1'.repeat(51)}`,
    BTC_BOB_WIF: `c${'2'.repeat(51)}`,
    BTC_ALICE_PUBKEY_HEX: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
    BTC_BOB_PUBKEY_HEX: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
  }));
});
