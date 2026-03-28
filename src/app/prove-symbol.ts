import { transitionSwapRecord } from '../domain/swap.js';
import type { SwapRecord } from '../domain/types.js';
import type { Clock } from '../infra/clock.js';
import { createModuleLogger } from '../infra/logger.js';
import type { SwapStore } from '../infra/swap-store.js';
import { announceSecretProofTransaction } from '../symbol/symbol-secret-proof.js';
import type { BuildSecretProofParams } from '../symbol/symbol-secret-proof.js';
import type { SignedSymbolTransaction } from '../symbol/symbol-client.js';
import { markSwapFailed } from './fail-swap.js';

type SecretProofAnnouncer = (params: BuildSecretProofParams) => Promise<SignedSymbolTransaction>;

export async function proveSymbolSwap(
  swapId: string,
  store: SwapStore,
  clock: Clock,
  announcer: SecretProofAnnouncer = announceSecretProofTransaction,
  runtimeSymbolPrivateKey?: string,
): Promise<SwapRecord> {
  let current = await store.load(swapId);
  const logger = createModuleLogger('app.prove-symbol', swapId);

  try {
    const symbolPrivateKey = runtimeSymbolPrivateKey ?? current.symbolSenderPrivateKey;
    const secretHex = current.secretHex;
    if (!symbolPrivateKey || !secretHex) {
      throw new Error('Symbol proof requires a private key and secret');
    }

    const announced = await announcer({
      nodeUrl: current.symbolNodeUrl,
      networkType: current.symbolNetworkType,
      generationHash: current.symbolGenerationHash,
      epochAdjustment: current.symbolEpochAdjustment,
      privateKey: symbolPrivateKey,
      recipientAddress: current.symbolRecipientAddress,
      secretHashHex: current.secretHashHex,
      secretHex,
    });

    current = transitionSwapRecord(
      current,
      'SYMBOL_PROOF_ANNOUNCED',
      {
        symbolProofTxHash: announced.hash,
        error: undefined,
      },
      clock.now().toISOString(),
    );
    await store.save(current);
    logger.info({ event: 'symbol_proof_announced', status: current.status, symbolProofTxHash: current.symbolProofTxHash });

    return current;
  } catch (error) {
    logger.error({ event: 'symbol_proof_failed', error: error instanceof Error ? error.message : String(error) });
    await markSwapFailed(current, error, store, clock);
    throw error;
  }
}
