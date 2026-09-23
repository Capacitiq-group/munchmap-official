// A client-supplied filename ("photo.jpg") or Content-Type header
// ("image/jpeg") is just a label the uploader chose — it proves nothing
// about what the bytes actually are. Everything here inspects the actual
// buffer instead.
//
// This is deliberately basic, not a malware scanner: it (1) confirms the
// file really is one of the types we allow by checking its magic bytes,
// (2) explicitly rejects known executable/script signatures even if they
// happen to also match nothing on our allowlist, and (3) does a shallow
// scan for embedded script/JS markers as a heuristic, not a guarantee.
// Real defense in depth for anything more sensitive than "restaurant photo
// or a food-safety certificate" would mean a dedicated scanning service
// (e.g. ClamAV, or a vendor API) sitting in front of storage — out of
// scope for what's built here.

export type AllowedFileKind = "jpeg" | "png" | "webp" | "pdf";

type Signature = { bytes: number[]; offset?: number };

const MAGIC_BYTES: Record<AllowedFileKind, Signature[]> = {
  jpeg: [{ bytes: [0xff, 0xd8, 0xff] }],
  png: [{ bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
  webp: [{ bytes: [0x52, 0x49, 0x46, 0x46] }], // "RIFF"; "WEBP" is checked separately at offset 8
  pdf: [{ bytes: [0x25, 0x50, 0x44, 0x46] }], // "%PDF"
};

// Signatures that mean "this is an executable or script," rejected
// outright regardless of what type was claimed or allowed.
const DANGEROUS_SIGNATURES: { name: string; sig: Signature }[] = [
  { name: "Windows executable (MZ/PE)", sig: { bytes: [0x4d, 0x5a] } },
  { name: "ELF executable", sig: { bytes: [0x7f, 0x45, 0x4c, 0x46] } },
  { name: "Mach-O executable", sig: { bytes: [0xcf, 0xfa, 0xed, 0xfe] } },
  { name: "Java class file", sig: { bytes: [0xca, 0xfe, 0xba, 0xbe] } },
  { name: "Shell script shebang", sig: { bytes: [0x23, 0x21] } }, // "#!"
];

// Zip-based formats (docx/xlsx/apk/jar all share this header) — none of
// our current upload types are zip-based, so any zip signature is
// unexpected and rejected rather than assumed benign.
const ZIP_SIGNATURE: Signature = { bytes: [0x50, 0x4b, 0x03, 0x04] };

const matchesSignature = (buffer: Buffer, sig: Signature): boolean => {
  const offset = sig.offset ?? 0;
  if (buffer.length < offset + sig.bytes.length) return false;
  return sig.bytes.every((byte, i) => buffer[offset + i] === byte);
};

// Heuristic only — a well-formed PDF can legitimately fail to contain any
// of these, and a hostile one could obfuscate them. This catches the
// common, unobfuscated case cheaply; it is not a substitute for a real
// PDF sanitizer if that risk matters more than "basic" for your use case.
const PDF_RED_FLAGS = ["/JavaScript", "/JS", "/OpenAction", "/Launch", "/EmbeddedFile"];

// Applies to every file regardless of claimed type — a valid JPEG/PNG/PDF
// header followed later by an HTML/script polyglot payload is a known
// content-sniffing attack against browsers/viewers that don't strictly
// respect Content-Type.
const SCRIPT_MARKERS = ["<script", "<?php", "<%", "<!doctype html", "<html"];

export type FileValidationResult = { valid: true } | { valid: false; reason: string };

/** Thrown by callers on a failed validateUploadedFile result, so route handlers can tell this apart from a real server error and return 400 instead of 500. */
export class FileValidationError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "FileValidationError";
  }
}

export const validateUploadedFile = (
  buffer: Buffer,
  allowedKinds: AllowedFileKind[]
): FileValidationResult => {
  if (!buffer || buffer.length === 0) {
    return { valid: false, reason: "File is empty" };
  }

  for (const { name, sig } of DANGEROUS_SIGNATURES) {
    if (matchesSignature(buffer, sig)) {
      return { valid: false, reason: `File appears to be an executable (${name}), not a document or image` };
    }
  }

  if (!allowedKinds.includes("pdf") && matchesSignature(buffer, ZIP_SIGNATURE)) {
    // Covers docx/xlsx/zip/apk/jar etc. sneaking in under an image/pdf claim.
    return { valid: false, reason: "Zip-based file formats are not accepted here" };
  }

  const matchedKind = allowedKinds.find((kind) => {
    if (kind === "webp") {
      return (
        matchesSignature(buffer, MAGIC_BYTES.webp[0]) &&
        buffer.length >= 12 &&
        buffer.toString("ascii", 8, 12) === "WEBP"
      );
    }
    return MAGIC_BYTES[kind].some((sig) => matchesSignature(buffer, sig));
  });

  if (!matchedKind) {
    return {
      valid: false,
      reason: `File content doesn't match any of the allowed types (${allowedKinds.join(", ")})`,
    };
  }

  // Shallow scan of a reasonable prefix — full-file scanning would be
  // needlessly expensive and isn't meaningfully more thorough against a
  // deliberately hostile file anyway. This is specifically for polyglot
  // tricks (a script/HTML payload prepended before a valid-looking header).
  const scanWindow = buffer.subarray(0, Math.min(buffer.length, 4096)).toString("latin1").toLowerCase();

  if (SCRIPT_MARKERS.some((marker) => scanWindow.includes(marker))) {
    return { valid: false, reason: "File contains embedded script/HTML content" };
  }

  if (matchedKind === "pdf") {
    // Unlike the polyglot check above, /JavaScript and friends are PDF
    // object keys that can appear anywhere in the file's structure — a
    // header-only scan would miss the vast majority of real cases. PDFs
    // are capped well below the size where a full-buffer string scan
    // would be a meaningful cost (a few ms even at several MB).
    const fullText = buffer.toString("latin1").toLowerCase();
    if (PDF_RED_FLAGS.some((flag) => fullText.includes(flag.toLowerCase()))) {
      return {
        valid: false,
        reason: "PDF contains active content (JavaScript/auto-launch) and was rejected",
      };
    }
  }

  return { valid: true };
};
