import { lockSymbolSwap } from '../../app/lock-symbol.js';
import { loadSymbolSigningEnv } from '../../config/env.js';
import { parseFlagArgs, requireStringArg } from '../args.js';
import { createCliClock } from '../clock.js';
import { writeCommandResult } from '../output.js';
import { presentSymbolLockResult } from '../presenters.js';
import { createCliStore } from '../store.js';

export async function runSymbolLockCommand(args: string[]): Promise<void> {
  const swapId = requireStringArg(parseFlagArgs(args), 'swap-id');
  const env = loadSymbolSigningEnv();
  const store = createCliStore(env.SWAP_DATA_DIR);
  const record = await lockSymbolSwap(swapId, store, createCliClock(), undefined, env.ALICE_SYMBOL_PRIVATE_KEY);

  writeCommandResult('symbol-lock', presentSymbolLockResult(record));
}
