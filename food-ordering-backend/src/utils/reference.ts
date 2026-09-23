import crypto from "crypto";

// Unambiguous alphabet: no 0/O/1/I to reduce misreads when a customer reads
// a reference aloud or types it in at a collection counter.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const randomCode = (length: number): string => {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
};

/** Customer-facing order reference, e.g. MM-7F3K9Q2A */
export const generateOrderReference = (): string => `MM-${randomCode(8)}`;

/**
 * Collection reference/QR payload. Kept separate from the order reference
 * and intentionally longer/less guessable, since it is what a restaurant
 * uses to physically release an order at the counter.
 */
export const generateCollectionReference = (): string => randomCode(10);

/** Short-link code, e.g. for a restaurant's printable marketing QR code. */
export const generateShortLinkCode = (): string => randomCode(7);
