import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { runWatchers } from '../../app/run-watchers.js';
import type { BitcoinRpcClient } from '../../bitcoin/btc-rpc.js';
import type { SwapRecord } from '../../domain/types.js';
import { FileSwapStore } from '../../infra/fs-store.js';
import type { Clock } from '../../infra/clock.js';
import type { SymbolWatcherClient } from '../../symbol/symbol-watcher.js';

class FixedClock implements Clock {
  public now(): Date {
    return new Date('2026-03-28T01:00:00.000Z');
  }
}

test('runWatchers moves refund broadcast to refund confirmed', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'swap-watchers-'));

  try {
    const store = new FileSwapStore(dir);
    const record: SwapRecord = {
      swapId: '11111111-1111-4111-8111-111111111111',
      status: 'BTC_REFUND_BROADCAST',
      secretHex: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
      secretHashHex: '2f287b4d3d4910f6cada9e1bd1b4648099e8c52c81aa4a6aebfa6fc86f19834e',
      symbolNodeUrl: 'http://localhost:3000',
      symbolNetworkType: 152,
      symbolGenerationHash: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
      symbolEpochAdjustment: 1615853185,
      symbolSenderPrivateKey: 'A'.repeat(64),
      symbolRecipientAddress: 'TB6M4Y5FL5I7L6JQ7J6A2V7QVJ6NBY5Q7Q5V7TA',
      symbolMosaicIdHex: '6bed913fa20223f8',
      symbolAmountRelative: '10',
      symbolDurationBlocks: 576,
      btcRpcUrl: 'http://127.0.0.1:18443',
      btcNetwork: 'regtest',
      btcWalletName: 'swapbob',
      btcAmountSats: 50000,
      btcRefundLocktime: 20,
      btcAlicePubKeyHex: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
      btcBobPubKeyHex: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
      btcAliceWif: `c${'1'.repeat(51)}`,
      btcBobWif: `c${'2'.repeat(51)}`,
      btcRedeemScriptHex: '51',
      btcP2wshAddress: 'bcrt1htlc',
      btcFundingTxId: 'aa'.repeat(32),
      btcRefundTxId: 'bb'.repeat(32),
      createdAt: '2026-03-28T00:00:00.000Z',
      updatedAt: '2026-03-28T00:30:00.000Z',
    };

    await store.save(record);

    const rpcClient: BitcoinRpcClient = {
      async call() {
        throw new Error('not used');
      },
      async sendToAddress() {
        throw new Error('not used');
      },
      async getTransaction() {
        return { confirmations: 2 };
      },
      async getRawTransaction() {
        throw new Error('not used');
      },
      async sendRawTransaction() {
        throw new Error('not used');
      },
    };
    const symbolClient: SymbolWatcherClient = {
      async getConfirmedTransaction() {
        return { confirmed: false };
      },
      async getChainHeight() {
        return 0;
      },
    };

    const next = await runWatchers(
      {
        swapId: record.swapId,
        btcMinConfirmations: 1,
        symbolMinConfirmations: 1,
      },
      store,
      rpcClient,
      symbolClient,
      new FixedClock(),
    );

    assert.equal(next.status, 'BTC_REFUND_CONFIRMED');
    assert.equal(next.updatedAt, '2026-03-28T01:00:00.000Z');
    assert.equal(next.secretHex, undefined);

    const persisted = JSON.parse(await readFile(store.getPath(record.swapId), 'utf8')) as SwapRecord;
    assert.equal(persisted.status, 'BTC_REFUND_CONFIRMED');
    assert.equal(persisted.secretHex, undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('runWatchers moves symbol proof announced to completed', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'swap-watchers-'));

  try {
    const store = new FileSwapStore(dir);
    const record: SwapRecord = {
      swapId: '22222222-2222-4222-8222-222222222222',
      status: 'SYMBOL_PROOF_ANNOUNCED',
      secretHex: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
      secretHashHex: '2f287b4d3d4910f6cada9e1bd1b4648099e8c52c81aa4a6aebfa6fc86f19834e',
      symbolNodeUrl: 'http://localhost:3000',
      symbolNetworkType: 152,
      symbolGenerationHash: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
      symbolEpochAdjustment: 1615853185,
      symbolSenderPrivateKey: 'A'.repeat(64),
      symbolRecipientAddress: 'TB6M4Y5FL5I7L6JQ7J6A2V7QVJ6NBY5Q7Q5V7TA',
      symbolMosaicIdHex: '6bed913fa20223f8',
      symbolAmountRelative: '10',
      symbolDurationBlocks: 576,
      symbolProofTxHash: 'cc'.repeat(32),
      btcRpcUrl: 'http://127.0.0.1:18443',
      btcNetwork: 'regtest',
      btcWalletName: 'swapbob',
      btcAmountSats: 50000,
      btcRefundLocktime: 20,
      btcAlicePubKeyHex: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
      btcBobPubKeyHex: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
      btcAliceWif: `c${'1'.repeat(51)}`,
      btcBobWif: `c${'2'.repeat(51)}`,
      createdAt: '2026-03-28T00:00:00.000Z',
      updatedAt: '2026-03-28T00:30:00.000Z',
    };

    await store.save(record);

    const rpcClient: BitcoinRpcClient = {
      async call() {
        throw new Error('not used');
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
    const symbolClient: SymbolWatcherClient = {
      async getConfirmedTransaction() {
        return { confirmed: true, height: 123 };
      },
      async getChainHeight() {
        throw new Error('not used');
      },
    };

    const next = await runWatchers(
      {
        swapId: record.swapId,
        btcMinConfirmations: 1,
        symbolMinConfirmations: 1,
      },
      store,
      rpcClient,
      symbolClient,
      new FixedClock(),
    );

    assert.equal(next.status, 'COMPLETED');
    assert.equal(next.symbolProofConfirmedHeight, 123);
    assert.equal(next.secretHex, undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
