import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { createSwap } from '../../app/create-swap.js';
import type { CreateSwapEnv } from '../../config/env.js';
import type { Clock } from '../../infra/clock.js';
import { FileSwapStore } from '../../infra/fs-store.js';

class FixedClock implements Clock {
  public now(): Date {
    return new Date('2026-03-28T01:00:00.000Z');
  }
}

function createEnv(dataDir: string): CreateSwapEnv {
  return {
    SYMBOL_NODE_URL: 'http://localhost:3000',
    SYMBOL_GENERATION_HASH: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
    SYMBOL_EPOCH_ADJUSTMENT: 1615853185,
    SYMBOL_NETWORK_TYPE: 152,
    BOB_SYMBOL_ADDRESS: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    BTC_NETWORK: 'regtest',
    BTC_RPC_URL: 'http://127.0.0.1:18443',
    BTC_WALLET_NAME: 'swapbob',
    BTC_ALICE_PUBKEY_HEX: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
    BTC_BOB_PUBKEY_HEX: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
    SWAP_DATA_DIR: dataDir,
  };
}

test('createSwap does not persist runtime private keys or WIF values', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'swap-create-'));

  try {
    const store = new FileSwapStore(dir);
    const record = await createSwap(
      {
        symbolAmountRelative: '10',
        btcAmountSats: 50_000,
      },
      createEnv(dir),
      store,
      new FixedClock(),
    );

    assert.equal(record.symbolSenderPrivateKey, undefined);
    assert.equal(record.btcAliceWif, undefined);
    assert.equal(record.btcBobWif, undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
