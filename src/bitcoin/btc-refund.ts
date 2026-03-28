import type { BitcoinRawTransactionOutput, BitcoinRpcClient } from './btc-rpc.js';
import {
  createSignedSpendPsbt,
  findOutputByAddress,
  witnessStackToScriptWitness,
} from './btc-spend.js';
import type { BitcoinNetworkName } from './btc-network.js';

const REFUND_FEE_SATS = 1_000;

export interface RefundHtlcParams {
  bitcoinNetwork: BitcoinNetworkName;
  fundingTxId: string;
  fundingAddress: string;
  redeemScriptHex: string;
  bobWif: string;
  bobPubKeyHex: string;
  refundLocktime: number;
}

export async function refundHtlc(
  rpcClient: BitcoinRpcClient,
  params: RefundHtlcParams,
): Promise<string> {
  const fundingTx = await rpcClient.getRawTransaction(params.fundingTxId);
  const output = findOutputByAddress(fundingTx, params.fundingAddress);
  const txHex = buildRefundTransactionHex(params, output);
  return rpcClient.sendRawTransaction(txHex);
}

export function buildRefundTransactionHex(
  params: RefundHtlcParams,
  output: BitcoinRawTransactionOutput,
): string {
  return createSignedSpendPsbt(
    {
      bitcoinNetwork: params.bitcoinNetwork,
      fundingTxId: params.fundingTxId,
      output,
      witnessScriptHex: params.redeemScriptHex,
      signerWif: params.bobWif,
      signerPubKeyHex: params.bobPubKeyHex,
      signerLabel: 'Bob',
      feeSats: REFUND_FEE_SATS,
      locktime: params.refundLocktime,
      sequence: 0,
    },
    (signature, witnessScript) =>
      witnessStackToScriptWitness([
        signature,
        Buffer.alloc(0),
        witnessScript,
      ]),
  );
}
