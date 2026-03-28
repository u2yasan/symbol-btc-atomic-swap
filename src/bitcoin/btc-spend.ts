import { Psbt, initEccLib, payments } from 'bitcoinjs-lib';
import { ECPairFactory } from 'ecpair';
import * as ecc from 'tiny-secp256k1';

import type { BitcoinNetworkName } from './btc-network.js';
import { getBitcoinJsNetwork } from './btc-network.js';
import { ValidationError } from '../domain/errors.js';
import { normalizeHex } from '../symbol/symbol-encoder.js';
import type { BitcoinRawTransaction, BitcoinRawTransactionOutput } from './btc-rpc.js';

initEccLib(ecc);

const ECPair = ECPairFactory(ecc);

export interface SpendContext {
  bitcoinNetwork: BitcoinNetworkName;
  fundingTxId: string;
  output: BitcoinRawTransactionOutput;
  witnessScriptHex: string;
  signerWif: string;
  signerPubKeyHex: string;
  signerLabel: string;
  feeSats: number;
  locktime?: number;
  sequence?: number;
}

export function findOutputByAddress(
  transaction: BitcoinRawTransaction,
  address: string,
): BitcoinRawTransactionOutput {
  const output = transaction.vout.find((candidate) => {
    const addresses = [
      candidate.scriptPubKey.address,
      ...(candidate.scriptPubKey.addresses ?? []),
    ].filter((value): value is string => typeof value === 'string');

    return addresses.includes(address);
  });

  if (!output) {
    throw new ValidationError(`Funding transaction ${transaction.txid} does not pay ${address}`);
  }

  return output;
}

export function createSignedSpendPsbt(
  context: SpendContext,
  witnessBuilder: (signature: Buffer, witnessScript: Buffer) => Buffer,
): string {
  const network = getBitcoinJsNetwork(context.bitcoinNetwork);
  const valueSats = btcToSats(context.output.value);
  const sendValueSats = valueSats - context.feeSats;

  if (sendValueSats <= 0) {
    throw new ValidationError('Funding output is too small to cover spend fee');
  }

  const keyPair = ECPair.fromWIF(context.signerWif, network);
  const signerPubKey = Buffer.from(normalizeHex(context.signerPubKeyHex), 'hex');
  const witnessScript = Buffer.from(normalizeHex(context.witnessScriptHex), 'hex');
  const scriptPubKey = Buffer.from(normalizeHex(context.output.scriptPubKey.hex), 'hex');

  if (!Buffer.from(keyPair.publicKey).equals(signerPubKey)) {
    throw new ValidationError(`${context.signerLabel} WIF does not match configured ${context.signerLabel} pubkey`);
  }

  const destination = payments.p2wpkh({ pubkey: signerPubKey, network }).address;
  if (!destination) {
    throw new ValidationError(`Failed to derive ${context.signerLabel} destination address`);
  }

  const psbt = new Psbt({ network });
  if (context.locktime !== undefined) {
    psbt.setVersion(2);
    psbt.setLocktime(context.locktime);
  }

  psbt.addInput({
    hash: context.fundingTxId,
    index: context.output.n,
    sequence: context.sequence,
    witnessUtxo: {
      script: scriptPubKey,
      value: valueSats,
    },
    witnessScript,
  });
  psbt.addOutput({
    address: destination,
    value: sendValueSats,
  });

  psbt.signInput(0, {
    publicKey: Buffer.from(keyPair.publicKey),
    sign: (hash: Buffer) => Buffer.from(keyPair.sign(hash)),
  });
  psbt.finalizeInput(0, (_index: number, input: { partialSig?: Array<{ signature: Buffer }> }) => {
    const signature = input.partialSig?.[0]?.signature;
    if (!signature) {
      throw new ValidationError(`Missing partial signature for ${context.signerLabel} input`);
    }

    return {
      finalScriptWitness: witnessBuilder(signature, witnessScript),
    };
  });

  return psbt.extractTransaction().toHex();
}

export function witnessStackToScriptWitness(witness: Buffer[]): Buffer {
  const parts: Buffer[] = [encodeVarInt(witness.length)];
  for (const item of witness) {
    parts.push(encodeVarInt(item.length));
    parts.push(item);
  }

  return Buffer.concat(parts);
}

function btcToSats(amountBtc: number): number {
  return Math.round(amountBtc * 100_000_000);
}

function encodeVarInt(value: number): Buffer {
  if (value < 0xfd) {
    return Buffer.from([value]);
  }

  if (value <= 0xffff) {
    const buffer = Buffer.allocUnsafe(3);
    buffer[0] = 0xfd;
    buffer.writeUInt16LE(value, 1);
    return buffer;
  }

  throw new ValidationError('VarInt encoding for large witness items is not implemented');
}
