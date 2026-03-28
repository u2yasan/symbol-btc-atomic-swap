import test from 'node:test';
import assert from 'node:assert/strict';

import { fundHtlcAddress } from '../../bitcoin/btc-funding.js';

test('fundHtlcAddress converts sats to BTC before RPC send', async () => {
  let capturedAddress = '';
  let capturedAmount = 0;

  const rpcClient = {
    async call() {
      throw new Error('not used');
    },
    async sendToAddress(address: string, amountBtc: number) {
      capturedAddress = address;
      capturedAmount = amountBtc;
      return 'txid123';
    },
    async getTransaction() {
      return {};
    },
    async getRawTransaction() {
      throw new Error('not used');
    },
    async sendRawTransaction() {
      throw new Error('not used');
    },
  };

  const txid = await fundHtlcAddress(rpcClient, 'bcrt1test', 50_000);

  assert.equal(txid, 'txid123');
  assert.equal(capturedAddress, 'bcrt1test');
  assert.equal(capturedAmount, 0.0005);
});
