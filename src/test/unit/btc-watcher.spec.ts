import test from 'node:test';
import assert from 'node:assert/strict';

import {
  extractSecretFromWitness,
  isRefundEligible,
  isTransactionConfirmed,
} from '../../bitcoin/btc-watcher.js';
import type { BitcoinRpcClient } from '../../bitcoin/btc-rpc.js';
import { fixedVector } from '../fixtures/vectors.js';

test('isTransactionConfirmed respects min confirmations', async () => {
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

  assert.equal(await isTransactionConfirmed(rpcClient, 'txid', 1), true);
  assert.equal(await isTransactionConfirmed(rpcClient, 'txid', 3), false);
});

test('isRefundEligible checks current block height against refund locktime', async () => {
  const rpcClient: BitcoinRpcClient = {
    async call<T>(method: string) {
      assert.equal(method, 'getblockcount');
      return 120 as T;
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

  assert.equal(await isRefundEligible(rpcClient, 120), true);
  assert.equal(await isRefundEligible(rpcClient, 121), false);
});

test('extractSecretFromWitness returns first valid 32-byte witness item', () => {
  const secretHex = extractSecretFromWitness({
    txid: 'redeemtx',
    vin: [
      { txinwitness: ['3044', fixedVector.secretHex, '01', fixedVector.redeemScriptHex] },
    ],
    vout: [],
  });

  assert.equal(secretHex, fixedVector.secretHex);
});

test('extractSecretFromWitness fails when no secret is present', () => {
  assert.throws(
    () =>
      extractSecretFromWitness({
        txid: 'redeemtx',
        vin: [{ txinwitness: ['3044', '01'] }],
        vout: [],
      }),
    /No 32-byte secret/,
  );
});
