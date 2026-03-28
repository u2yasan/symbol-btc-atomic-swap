import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { _testOnly_maxPersistedErrorLength, toErrorMessage } from '../../app/fail-swap.js';
import { fundBtcSwap } from '../../app/fund-btc.js';
import { createSwap } from '../../app/create-swap.js';
import { FileSwapStore } from '../../infra/fs-store.js';
import type { Clock } from '../../infra/clock.js';
import type { BitcoinRpcClient } from '../../bitcoin/btc-rpc.js';
import type { Env } from '../../config/env.js';

class FixedClock implements Clock {
  public now(): Date {
    return new Date('2026-03-28T01:00:00.000Z');
  }
}

function createEnv(dataDir: string): Env {
  return {
    SYMBOL_NODE_URL: 'http://localhost:3000',
    SYMBOL_GENERATION_HASH: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
    SYMBOL_EPOCH_ADJUSTMENT: 1615853185,
    SYMBOL_NETWORK_TYPE: 152,
    ALICE_SYMBOL_PRIVATE_KEY: '1'.repeat(64),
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
    BTC_MIN_CONFIRMATIONS: 1,
    SYMBOL_MIN_CONFIRMATIONS: 1,
    SWAP_DATA_DIR: dataDir,
    LOG_LEVEL: 'debug',
  };
}

test('fundBtcSwap persists FAILED status when RPC funding fails', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'swap-fail-'));

  try {
    const store = new FileSwapStore(dir);
    const created = await createSwap(
      {
        symbolAmountRelative: '10',
        btcAmountSats: 50_000,
      },
      createEnv(dir),
      store,
      new FixedClock(),
    );
    await store.save({
      ...created,
      status: 'SYMBOL_LOCK_CONFIRMED',
      updatedAt: '2026-03-28T00:30:00.000Z',
    });

    const rpcClient: BitcoinRpcClient = {
      async call() {
        throw new Error('not used');
      },
      async sendToAddress() {
        throw new Error('rpc funding failed');
      },
      async getTransaction() {
        throw new Error('not used');
      },
      async getRawTransaction() {
        throw new Error('not used');
      },
      async sendRawTransaction() {
        throw new Error('not used');
      },
    };

    await assert.rejects(() => fundBtcSwap(created.swapId, store, rpcClient, new FixedClock()), /rpc funding failed/);

    const failed = await store.load(created.swapId);
    assert.equal(failed.status, 'FAILED');
    assert.equal(failed.error, 'rpc funding failed');
    assert.equal(failed.secretHex, undefined);
    assert.equal(failed.symbolSenderPrivateKey, undefined);
    assert.equal(failed.btcAliceWif, undefined);
    assert.equal(failed.btcBobWif, undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('toErrorMessage truncates oversized messages for persistence', () => {
  const maxLength = _testOnly_maxPersistedErrorLength();
  const message = 'x'.repeat(maxLength + 25);
  const normalized = toErrorMessage(new Error(message));

  assert.equal(normalized.length, maxLength);
  assert.equal(normalized.endsWith('...'), true);
});
