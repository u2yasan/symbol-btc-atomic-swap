import assert from 'node:assert/strict';
import test from 'node:test';

import { isSymbolTransactionConfirmed, type SymbolWatcherClient } from '../../symbol/symbol-watcher.js';

test('isSymbolTransactionConfirmed honors minimum confirmations using chain height', async () => {
  const client: SymbolWatcherClient = {
    async getConfirmedTransaction() {
      return { confirmed: true, height: 100 };
    },
    async getChainHeight() {
      return 101;
    },
  };

  const confirmed = await isSymbolTransactionConfirmed(client, 'hash', 2);
  const notConfirmed = await isSymbolTransactionConfirmed(client, 'hash', 3);

  assert.deepEqual(confirmed, { confirmed: true, height: 100 });
  assert.deepEqual(notConfirmed, { confirmed: false, height: 100 });
});

test('isSymbolTransactionConfirmed returns false when tx height is unavailable for depth checks', async () => {
  const client: SymbolWatcherClient = {
    async getConfirmedTransaction() {
      return { confirmed: true };
    },
    async getChainHeight() {
      throw new Error('not used');
    },
  };

  const result = await isSymbolTransactionConfirmed(client, 'hash', 2);
  assert.deepEqual(result, { confirmed: false });
});

test('isSymbolTransactionConfirmed returns confirmed tx immediately when minimum is 1', async () => {
  const client: SymbolWatcherClient = {
    async getConfirmedTransaction() {
      return { confirmed: true };
    },
    async getChainHeight() {
      throw new Error('not used');
    },
  };

  const result = await isSymbolTransactionConfirmed(client, 'hash', 1);
  assert.deepEqual(result, { confirmed: true });
});
