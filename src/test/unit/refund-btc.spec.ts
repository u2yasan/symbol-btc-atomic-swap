import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { createSwap } from '../../app/create-swap.js';
import { refundBtcSwap } from '../../app/refund-btc.js';
import type { BitcoinRpcClient } from '../../bitcoin/btc-rpc.js';
import type { Env } from '../../config/env.js';
import type { Clock } from '../../infra/clock.js';
import { FileSwapStore } from '../../infra/fs-store.js';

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

test('refundBtcSwap rejects refund before locktime without changing swap state', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'swap-refund-'));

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
      status: 'BTC_HTLC_CONFIRMED',
      btcFundingTxId: 'aa'.repeat(32),
      btcP2wshAddress: 'bcrt1htlc',
      btcRedeemScriptHex: '51',
      updatedAt: '2026-03-28T00:30:00.000Z',
    });

    const rpcClient: BitcoinRpcClient = {
      async call<T>(method: string) {
        assert.equal(method, 'getblockcount');
        return 19 as T;
      },
      async sendToAddress() {
        throw new Error('not used');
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

    await assert.rejects(
      () => refundBtcSwap(created.swapId, store, rpcClient, new FixedClock(), `c${'2'.repeat(51)}`),
      /BTC refund is not yet eligible/,
    );

    const unchanged = await store.load(created.swapId);
    assert.equal(unchanged.status, 'BTC_HTLC_CONFIRMED');
    assert.equal(unchanged.error, undefined);
    assert.equal(unchanged.updatedAt, '2026-03-28T00:30:00.000Z');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
