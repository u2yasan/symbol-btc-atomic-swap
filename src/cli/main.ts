import { runCreateCommand } from './commands/create.js';
import { runStatusCommand } from './commands/status.js';
import { runBtcFundCommand } from './commands/btc-fund.js';
import { runBtcRedeemCommand } from './commands/btc-redeem.js';
import { runBtcRefundCommand } from './commands/btc-refund.js';
import { runSymbolLockCommand } from './commands/symbol-lock.js';
import { runSymbolProofCommand } from './commands/symbol-proof.js';
import { runWatchCommand } from './commands/watch.js';
import { runCheckEnvCommand } from './commands/check-env.js';
import { CliUsageError, formatCliError } from './error.js';

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);

  switch (command) {
    case 'help':
    case '--help':
    case '-h':
    case undefined:
      printHelp();
      return;
    case 'create':
      await runCreateCommand(args);
      return;
    case 'status':
      await runStatusCommand(args);
      return;
    case 'btc-fund':
      await runBtcFundCommand(args);
      return;
    case 'symbol-lock':
      await runSymbolLockCommand(args);
      return;
    case 'symbol-proof':
      await runSymbolProofCommand(args);
      return;
    case 'btc-redeem':
      await runBtcRedeemCommand(args);
      return;
    case 'btc-refund':
      await runBtcRefundCommand(args);
      return;
    case 'watch':
      await runWatchCommand(args);
      return;
    case 'check-env':
      await runCheckEnvCommand(args);
      return;
    default:
      throw new CliUsageError(
        'UNSUPPORTED_COMMAND',
        [
          `Unsupported command: ${command ?? '<empty>'}`,
          '',
          'Run `npm run cli -- --help` for usage.',
        ].join('\n'),
      );
  }
}

function printHelp(): void {
  process.stdout.write(
    [
      'Usage: npm run cli -- <command> [args]',
      '',
      'Commands:',
      '  create --symbol-amount <amount> --btc-amount-sats <sats> [--symbol-recipient <addr>] [--btc-alice-pubkey <hex>] [--btc-bob-pubkey <hex>]',
      '    env: SYMBOL_NODE_URL, SYMBOL_GENERATION_HASH, SYMBOL_EPOCH_ADJUSTMENT, SYMBOL_NETWORK_TYPE, BOB_SYMBOL_ADDRESS, BTC_NETWORK, BTC_RPC_URL, BTC_WALLET_NAME, BTC_ALICE_PUBKEY_HEX, BTC_BOB_PUBKEY_HEX, SWAP_DATA_DIR',
      '  status --swap-id <swapId> [--summary]',
      '    env: SWAP_DATA_DIR',
      '  symbol-lock --swap-id <swapId>',
      '    env: ALICE_SYMBOL_PRIVATE_KEY, SWAP_DATA_DIR',
      '  btc-fund --swap-id <swapId>',
      '    env: BTC_RPC_USER, BTC_RPC_PASSWORD, SWAP_DATA_DIR',
      '  btc-redeem --swap-id <swapId>',
      '    env: BTC_RPC_USER, BTC_RPC_PASSWORD, BTC_ALICE_WIF, SWAP_DATA_DIR',
      '  symbol-proof --swap-id <swapId>',
      '    env: ALICE_SYMBOL_PRIVATE_KEY, SWAP_DATA_DIR',
      '  btc-refund --swap-id <swapId>',
      '    env: BTC_RPC_USER, BTC_RPC_PASSWORD, BTC_BOB_WIF, SWAP_DATA_DIR',
      '  watch --swap-id <swapId> [--summary] [--loop] [--interval-ms <ms>] [--max-iterations <count>]',
      '    env: BTC_RPC_USER, BTC_RPC_PASSWORD, BTC_MIN_CONFIRMATIONS, SYMBOL_MIN_CONFIRMATIONS, SWAP_DATA_DIR',
      '  check-env --for <target>',
      '    env: depends on target; target must be one of create, status, watch, btc-fund, btc-redeem, btc-refund, symbol-lock, symbol-proof, real-e2e, testnet-manual',
      '',
      'Notes:',
      '  status/watch full output is sanitized',
      '  use --summary for compact operator-facing output',
      '',
    ].join('\n'),
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${JSON.stringify({ ok: false, ...formatCliError(error) }, null, 2)}\n`);
  process.exitCode = 1;
});
