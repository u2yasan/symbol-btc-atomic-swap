import { loadCreateSwapEnv } from '../../config/env.js';
import { createSwap } from '../../app/create-swap.js';
import {
  optionalCompressedPubKeyHexArg,
  optionalSymbolAddressArg,
  parseFlagArgs,
  requirePositiveIntegerArg,
  requirePositiveIntegerStringArg,
} from '../args.js';
import { createCliClock } from '../clock.js';
import { writeCommandResult } from '../output.js';
import { presentCreateResult } from '../presenters.js';
import { createCliStore } from '../store.js';

export async function runCreateCommand(args: string[]): Promise<void> {
  const options = parseFlagArgs(args);
  const env = loadCreateSwapEnv();
  const store = createCliStore(env.SWAP_DATA_DIR);

  const record = await createSwap(
    {
      symbolAmountRelative: requirePositiveIntegerStringArg(options, 'symbol-amount'),
      btcAmountSats: requirePositiveIntegerArg(options, 'btc-amount-sats'),
      symbolRecipientAddress: optionalSymbolAddressArg(options, 'symbol-recipient'),
      btcAlicePubKeyHex: optionalCompressedPubKeyHexArg(options, 'btc-alice-pubkey'),
      btcBobPubKeyHex: optionalCompressedPubKeyHexArg(options, 'btc-bob-pubkey'),
    },
    env,
    store,
    createCliClock(),
  );

  writeCommandResult('create', presentCreateResult(record, store.getPath(record.swapId)));
}
