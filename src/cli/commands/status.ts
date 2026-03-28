import { loadStoreEnv } from '../../config/env.js';
import { parseFlagArgs, requireStringArg, wantsSummaryOutput } from '../args.js';
import { writeCommandResult } from '../output.js';
import { presentSwapRecord } from '../presenters.js';
import { createCliStore } from '../store.js';
import { summarizeSwapRecord } from '../summary.js';

export async function runStatusCommand(args: string[]): Promise<void> {
  const parsedArgs = parseFlagArgs(args);
  const swapId = requireStringArg(parsedArgs, 'swap-id');
  const summary = wantsSummaryOutput(parsedArgs);
  const env = loadStoreEnv();
  const store = createCliStore(env.SWAP_DATA_DIR);
  const record = await store.load(swapId);
  writeCommandResult('status', summary ? summarizeSwapRecord(record) : presentSwapRecord(record));
}
