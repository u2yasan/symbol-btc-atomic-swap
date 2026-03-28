import { opcodes, payments, script } from 'bitcoinjs-lib';

import type { BitcoinNetworkName } from './btc-network.js';
import { getBitcoinJsNetwork } from './btc-network.js';
import { ValidationError } from '../domain/errors.js';
import { validateSecretHashHex, normalizeHex } from '../symbol/symbol-encoder.js';

export interface BuildHtlcParams {
  bitcoinNetwork: BitcoinNetworkName;
  secretHashHex: string;
  alicePubKeyHex: string;
  bobPubKeyHex: string;
  refundLocktime: number;
}

export interface BuiltHtlc {
  redeemScriptHex: string;
  p2wshAddress: string;
}

export function buildHtlc(params: BuildHtlcParams): BuiltHtlc {
  if (!Number.isInteger(params.refundLocktime) || params.refundLocktime < 0) {
    throw new ValidationError('Refund locktime must be a non-negative integer');
  }

  const network = getBitcoinJsNetwork(params.bitcoinNetwork);
  const secretHash = Buffer.from(validateSecretHashHex(params.secretHashHex), 'hex');
  const alicePubKey = parsePubKey(params.alicePubKeyHex, 'Alice');
  const bobPubKey = parsePubKey(params.bobPubKeyHex, 'Bob');

  const redeemScript = script.compile([
    opcodes.OP_IF,
    opcodes.OP_HASH256,
    secretHash,
    opcodes.OP_EQUALVERIFY,
    alicePubKey,
    opcodes.OP_CHECKSIG,
    opcodes.OP_ELSE,
    script.number.encode(params.refundLocktime),
    opcodes.OP_CHECKLOCKTIMEVERIFY,
    opcodes.OP_DROP,
    bobPubKey,
    opcodes.OP_CHECKSIG,
    opcodes.OP_ENDIF,
  ]);

  const payment = payments.p2wsh({
    redeem: { output: redeemScript, network },
    network,
  });

  if (!payment.address) {
    throw new ValidationError('Failed to derive P2WSH address');
  }

  return {
    redeemScriptHex: redeemScript.toString('hex'),
    p2wshAddress: payment.address,
  };
}

function parsePubKey(value: string, label: string): Buffer {
  const normalized = normalizeHex(value);
  if (normalized.length !== 66) {
    throw new ValidationError(`${label} pubkey must be compressed 33-byte hex`);
  }

  return Buffer.from(normalized, 'hex');
}
