import { proveSymbolSwap } from '../../app/prove-symbol.js';
import { loadSymbolSigningEnv } from '../../config/env.js';
import { parseFlagArgs, requireStringArg } from '../args.js';
import { createCliClock } from '../clock.js';
import { writeCommandResult } from '../output.js';
import { presentSymbolProofResult } from '../presenters.js';
import { createCliStore } from '../store.js';

export async function runSymbolProofCommand(args: string[]): Promise<void> {
  const swapId = requireStringArg(parseFlagArgs(args), 'swap-id');
  const env = loadSymbolSigningEnv();
  const store = createCliStore(env.SWAP_DATA_DIR);
  const record = await proveSymbolSwap(swapId, store, createCliClock(), undefined, env.ALICE_SYMBOL_PRIVATE_KEY);

  writeCommandResult('symbol-proof', presentSymbolProofResult(record));
}
