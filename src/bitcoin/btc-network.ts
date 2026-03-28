import type { Network } from 'bitcoinjs-lib';
import { networks } from 'bitcoinjs-lib';

import { ValidationError } from '../domain/errors.js';

export const bitcoinNetworks = ['regtest', 'testnet'] as const;

export type BitcoinNetworkName = (typeof bitcoinNetworks)[number];

export function getBitcoinJsNetwork(name: BitcoinNetworkName): Network {
  switch (name) {
    case 'regtest':
      return networks.regtest;
    case 'testnet':
      return networks.testnet;
    default:
      throw new ValidationError(`Unsupported Bitcoin network: ${name satisfies never}`);
  }
}

export function isRegtestNetwork(name: BitcoinNetworkName): boolean {
  return name === 'regtest';
}
