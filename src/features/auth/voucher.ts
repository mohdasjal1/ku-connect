// BR-024: fee voucher is a JPG, PNG or PDF up to 5 MB. The type is decided from the file's first bytes
// (magic numbers), never from its name or the browser-declared MIME type (CODING_STANDARDS "Uploads").
// Shared by the signup API (server) and the signup form (early client-side feedback).

export const MAX_VOUCHER_BYTES = 5 * 1024 * 1024; // same as the "vouchers" bucket limit (migration 2)

export type VoucherCheck =
  | { ok: true; mimeType: "image/jpeg" | "image/png" | "application/pdf"; extension: "jpg" | "png" | "pdf" }
  | { ok: false; code: "VOUCHER_TYPE" | "VOUCHER_SIZE" };

const startsWith = (head: Uint8Array, sig: number[]) => sig.every((b, i) => head[i] === b);

/** @param head the first bytes of the file (at least 8); @param size the full file size in bytes */
export function checkVoucher(head: Uint8Array, size: number): VoucherCheck {
  if (size > MAX_VOUCHER_BYTES) return { ok: false, code: "VOUCHER_SIZE" };
  if (startsWith(head, [0xff, 0xd8, 0xff])) return { ok: true, mimeType: "image/jpeg", extension: "jpg" };
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ok: true, mimeType: "image/png", extension: "png" };
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { ok: true, mimeType: "application/pdf", extension: "pdf" };
  return { ok: false, code: "VOUCHER_TYPE" };
}
