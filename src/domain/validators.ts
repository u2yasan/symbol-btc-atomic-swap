import { z } from 'zod';
import { bitcoinNetworks } from './bitcoin-network.js';

export const symbolAddressSchema = z.string().regex(/^[A-Z2-7]{39}$/);
export const normalizedSymbolAddressSchema = z.string().transform((value) => value.toUpperCase()).pipe(symbolAddressSchema);
export const bitcoinNetworkSchema = z.enum(bitcoinNetworks);

export const compressedPubKeyHexSchema = z.string().regex(/^(02|03)[0-9a-f]{64}$/);
export const normalizedCompressedPubKeyHexSchema = z.string().transform((value) => value.toLowerCase()).pipe(compressedPubKeyHexSchema);

export const positiveIntegerStringSchema = z.string().regex(/^[1-9][0-9]*$/);
export const secretHexSchema = z.string().regex(/^[0-9a-f]{64}$/);
export const hash256HexSchema = z.string().regex(/^[0-9a-f]{64}$/);
export const mosaicIdHexSchema = z.string().regex(/^[0-9a-f]{16}$/);
export const txHashHexSchema = z.string().regex(/^[0-9a-f]{64}$/);
export const generationHashHexSchema = z.string().regex(/^[0-9A-F]{64}$/);
export const normalizedGenerationHashHexSchema = z.string().transform((value) => value.toUpperCase()).pipe(generationHashHexSchema);
export const privateKeyHexSchema = z.string().regex(/^[0-9a-f]{64}$/);
export const normalizedPrivateKeyHexSchema = z.string().transform((value) => value.toLowerCase()).pipe(privateKeyHexSchema);
export const wifSchema = z.string().regex(/^[5KL9c][1-9A-HJ-NP-Za-km-z]{50,51}$/);
export const evenLengthHexSchema = z.string().regex(/^(?:[0-9a-f]{2})+$/);
export const persistedErrorSchema = z.string().max(500);
