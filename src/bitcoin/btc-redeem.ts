import { validateSecretHex } from '../symbol/symbol-encoder.js';
import type {
  BitcoinRawTransactionOutput,
  BitcoinRpcClient,
} from './btc-rpc.js';
import {
  createSignedSpendPsbt,
  findOutputByAddress,
  witnessStackToScriptWitness,
} from './btc-spend.js';
import type { BitcoinNetworkName } from './btc-network.js';

const REDEEM_FEE_SATS = 1_000;

export interface RedeemHtlcParams {
  bitcoinNetwork: BitcoinNetworkName;
  fundingTxId: string;
  fundingAddress: string;
  redeemScriptHex: string;
  aliceWif: string;
  alicePubKeyHex: string;
  secretHex: string;
}

export async function redeemHtlc(
  rpcClient: BitcoinRpcClient,
  params: RedeemHtlcParams,
): Promise<string> {
  const fundingTx = await rpcClient.getRawTransaction(params.fundingTxId);
  const output = findOutputByAddress(fundingTx, params.fundingAddress);
  const txHex = buildRedeemTransactionHex(params, output);
  return rpcClient.sendRawTransaction(txHex);
}

export function buildRedeemTransactionHex(
  params: RedeemHtlcParams,
  output: BitcoinRawTransactionOutput,
): string {
  const secret = Buffer.from(validateSecretHex(params.secretHex), 'hex');
  return createSignedSpendPsbt(
    {
      bitcoinNetwork: params.bitcoinNetwork,
      fundingTxId: params.fundingTxId,
      output,
      witnessScriptHex: params.redeemScriptHex,
      signerWif: params.aliceWif,
      signerPubKeyHex: params.alicePubKeyHex,
      signerLabel: 'Alice',
      feeSats: REDEEM_FEE_SATS,
    },
    (signature, witnessScript) =>
      witnessStackToScriptWitness([
        signature,
        secret,
        Buffer.from([1]),
        witnessScript,
      ]),
  );
}
