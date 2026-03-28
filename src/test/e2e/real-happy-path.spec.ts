import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { ZodError } from 'zod';

import { createSwap } from '../../app/create-swap.js';
import { fundBtcSwap } from '../../app/fund-btc.js';
import { lockSymbolSwap } from '../../app/lock-symbol.js';
import { proveSymbolSwap } from '../../app/prove-symbol.js';
import { redeemBtcSwap } from '../../app/redeem-btc.js';
import { isRegtestNetwork } from '../../bitcoin/btc-network.js';
import { runWatchers } from '../../app/run-watchers.js';
import { loadEnv } from '../../config/env.js';
import { SystemClock } from '../../infra/clock.js';
import { FileSwapStore } from '../../infra/fs-store.js';
import { BitcoinRpcHttpClient } from '../../bitcoin/btc-rpc.js';
import { SymbolHttpWatcherClient } from '../../symbol/symbol-watcher.js';

const shouldRun = process.env.RUN_REAL_E2E === '1';

const realHappyPath = async (context: TestContext) => {
  if (!shouldRun) {
    context.skip('set RUN_REAL_E2E=1 and provide a valid .env to enable real-environment execution');
    return;
  }

  const tempDir = await mkdtemp(join(tmpdir(), 'swap-real-e2e-'));

  try {
    const env = loadRealE2EEnv(tempDir);
    if (!isRegtestNetwork(env.BTC_NETWORK)) {
      context.skip('real-e2e automation only mines confirmations on regtest; CLI/runtime Bitcoin support includes testnet');
      return;
    }

    const clock = new SystemClock();
    const store = new FileSwapStore(env.SWAP_DATA_DIR);
    const btcClient = new BitcoinRpcHttpClient({
      rpcUrl: env.BTC_RPC_URL,
      rpcUser: env.BTC_RPC_USER,
      rpcPassword: env.BTC_RPC_PASSWORD,
      walletName: env.BTC_WALLET_NAME,
    });
    const symbolClient = new SymbolHttpWatcherClient(env.SYMBOL_NODE_URL);

    const created = await createSwap(
      {
        symbolAmountRelative: '10',
        btcAmountSats: 50_000,
      },
      env,
      store,
      clock,
    );

    const lockAnnounced = await lockSymbolSwap(created.swapId, store, clock, undefined, env.ALICE_SYMBOL_PRIVATE_KEY);
    assert.equal(lockAnnounced.status, 'SYMBOL_LOCK_ANNOUNCED');
    await waitForStatus(created.swapId, 'SYMBOL_LOCK_CONFIRMED', store, btcClient, symbolClient, clock, env.BTC_MIN_CONFIRMATIONS, env.SYMBOL_MIN_CONFIRMATIONS);

    const funded = await fundBtcSwap(created.swapId, store, btcClient, clock);
    assert.equal(funded.status, 'BTC_HTLC_FUNDED');
    await mineRegtestBlock(btcClient);
    await waitForStatus(created.swapId, 'BTC_HTLC_CONFIRMED', store, btcClient, symbolClient, clock, env.BTC_MIN_CONFIRMATIONS, env.SYMBOL_MIN_CONFIRMATIONS);

    const redeemed = await redeemBtcSwap(created.swapId, store, btcClient, clock, env.BTC_ALICE_WIF);
    assert.equal(redeemed.status, 'BTC_REDEEM_BROADCAST');
    await mineRegtestBlock(btcClient);
    await waitForStatus(created.swapId, 'BTC_REDEEM_CONFIRMED', store, btcClient, symbolClient, clock, env.BTC_MIN_CONFIRMATIONS, env.SYMBOL_MIN_CONFIRMATIONS);

    const proofAnnounced = await proveSymbolSwap(created.swapId, store, clock, undefined, env.ALICE_SYMBOL_PRIVATE_KEY);
    assert.equal(proofAnnounced.status, 'SYMBOL_PROOF_ANNOUNCED');
    const completed = await waitForStatus(created.swapId, 'COMPLETED', store, btcClient, symbolClient, clock, env.BTC_MIN_CONFIRMATIONS, env.SYMBOL_MIN_CONFIRMATIONS);
    assert.equal(completed.status, 'COMPLETED');
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
};

test('real environment happy path reaches COMPLETED', { timeout: 15 * 60 * 1000 }, realHappyPath);

async function waitForStatus(
  swapId: string,
  expectedStatus: string,
  store: FileSwapStore,
  btcClient: BitcoinRpcHttpClient,
  symbolClient: SymbolHttpWatcherClient,
  clock: SystemClock,
  btcMinConfirmations: number,
  symbolMinConfirmations: number,
): Promise<Awaited<ReturnType<FileSwapStore['load']>>> {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const record = await runWatchers(
      { swapId, btcMinConfirmations, symbolMinConfirmations },
      store,
      btcClient,
      symbolClient,
      clock,
    );

    if (record.status === expectedStatus) {
      return record;
    }

    if (record.status === 'FAILED') {
      throw new Error(`Swap failed while waiting for ${expectedStatus}: ${record.error ?? 'unknown error'}`);
    }

    await sleep(2_000);
  }

  const last = await store.load(swapId);
  throw new Error(`Timed out waiting for ${expectedStatus}. Current status: ${last.status}`);
}

async function mineRegtestBlock(btcClient: BitcoinRpcHttpClient): Promise<void> {
  const address = await btcClient.call<string>('getnewaddress', []);
  await btcClient.call('generatetoaddress', [1, address]);
}

function loadRealE2EEnv(tempDir: string) {
  try {
    return loadEnv({
      ...process.env,
      SWAP_DATA_DIR: tempDir,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const missingFields = error.issues
        .filter((issue) => issue.code === 'invalid_type' && issue.received === 'undefined')
        .map((issue) => issue.path.join('.') || '<root>');
      const invalidFields = error.issues
        .filter((issue) => !(issue.code === 'invalid_type' && issue.received === 'undefined'))
        .map((issue) => issue.path.join('.') || '<root>');

      const parts = ['Invalid real E2E environment'];
      if (missingFields.length > 0) {
        parts.push(`missing: ${missingFields.join(', ')}`);
      }
      if (invalidFields.length > 0) {
        parts.push(`invalid: ${invalidFields.join(', ')}`);
      }

      throw new Error(parts.join('; '));
    }

    throw error;
  }
}
