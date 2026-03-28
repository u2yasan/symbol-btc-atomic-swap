import { runWatchers } from '../../app/run-watchers.js';
import { loadWatchEnv } from '../../config/env.js';
import { isTerminalSwapStatus } from '../../domain/state-machine.js';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  hasBooleanFlag,
  optionalNumberArg,
  parseFlagArgs,
  requireStringArg,
  wantsSummaryOutput,
} from '../args.js';
import { createCliBitcoinRpcClient } from '../bitcoin-rpc.js';
import { createCliClock } from '../clock.js';
import { CliUsageError } from '../error.js';
import { writeCommandResult } from '../output.js';
import { presentSwapRecord } from '../presenters.js';
import { summarizeSwapRecord } from '../summary.js';
import { createCliStore } from '../store.js';
import { createCliSymbolWatcherClient } from '../symbol.js';

export async function runWatchCommand(args: string[]): Promise<void> {
  const options = parseArgs(args);
  const env = loadWatchEnv();
  const store = createCliStore(env.SWAP_DATA_DIR);
  const existing = await store.load(options.swapId);
  const rpcClient = createCliBitcoinRpcClient(env, existing.btcRpcUrl, existing.btcWalletName);
  const symbolClient = createCliSymbolWatcherClient(existing.symbolNodeUrl);
  const clock = createCliClock();

  let iteration = 0;
  let record = await runWatchers(
    {
      swapId: options.swapId,
      btcMinConfirmations: env.BTC_MIN_CONFIRMATIONS,
      symbolMinConfirmations: env.SYMBOL_MIN_CONFIRMATIONS,
    },
    store,
    rpcClient,
    symbolClient,
    clock,
  );

  while (
    options.loop
    && !isTerminalSwapStatus(record.status)
    && (options.maxIterations === undefined || iteration + 1 < options.maxIterations)
  ) {
    iteration += 1;
    await sleep(options.intervalMs);
    record = await runWatchers(
      {
        swapId: options.swapId,
        btcMinConfirmations: env.BTC_MIN_CONFIRMATIONS,
        symbolMinConfirmations: env.SYMBOL_MIN_CONFIRMATIONS,
      },
      store,
      rpcClient,
      symbolClient,
      clock,
    );
  }

  writeCommandResult('watch', options.summary ? summarizeSwapRecord(record) : presentSwapRecord(record));
}

interface WatchCommandOptions {
  swapId: string;
  loop: boolean;
  summary: boolean;
  intervalMs: number;
  maxIterations?: number;
}

function parseArgs(args: string[]): WatchCommandOptions {
  const parsedArgs = parseFlagArgs(args);
  const swapId = requireStringArg(parsedArgs, 'swap-id');
  const loop = hasBooleanFlag(parsedArgs, 'loop');
  const summary = wantsSummaryOutput(parsedArgs);
  const intervalMs = optionalNumberArg(parsedArgs, 'interval-ms') ?? 5_000;
  const maxIterations = optionalNumberArg(parsedArgs, 'max-iterations');

  if (!Number.isInteger(intervalMs) || intervalMs <= 0) {
    throw new CliUsageError('INVALID_ARGUMENT', '--interval-ms must be a positive integer');
  }

  if (maxIterations !== undefined && (!Number.isInteger(maxIterations) || maxIterations <= 0)) {
    throw new CliUsageError('INVALID_ARGUMENT', '--max-iterations must be a positive integer');
  }

  return {
    swapId,
    loop,
    summary,
    intervalMs,
    maxIterations,
  };
}
