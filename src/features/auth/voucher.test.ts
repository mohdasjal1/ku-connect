import { describe, expect, test } from "vitest";
import { MAX_VOUCHER_BYTES, checkVoucher } from "./voucher";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(32).fill(0)]);
const JPG = bytes(0xff, 0xd8, 0xff, 0xe0);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
const PDF = bytes(0x25, 0x50, 0x44, 0x46, 0x2d); // "%PDF-"

describe("checkVoucher (BR-024: JPG, PNG or PDF up to 5 MB)", () => {
  test.each([
    ["JPG", JPG, "image/jpeg", "jpg"],
    ["PNG", PNG, "image/png", "png"],
    ["PDF", PDF, "application/pdf", "pdf"],
  ])("accepts a real %s by its content", (_n, head, mime, ext) => {
    expect(checkVoucher(head, head.length)).toEqual({ ok: true, mimeType: mime, extension: ext });
  });

  test("rejects other content even if it was named .pdf (type is read from bytes, not the name)", () => {
    const exe = bytes(0x4d, 0x5a, 0x90, 0x00); // "MZ" Windows executable
    expect(checkVoucher(exe, exe.length)).toEqual({ ok: false, code: "VOUCHER_TYPE" });
  });

  test("rejects an empty file", () => {
    expect(checkVoucher(new Uint8Array(), 0)).toEqual({ ok: false, code: "VOUCHER_TYPE" });
  });

  test("accepts exactly 5 MB", () => {
    expect(checkVoucher(PDF, MAX_VOUCHER_BYTES).ok).toBe(true);
  });

  test("rejects anything over 5 MB", () => {
    expect(checkVoucher(PDF, MAX_VOUCHER_BYTES + 1)).toEqual({ ok: false, code: "VOUCHER_SIZE" });
  });

  test("5 MB means 5 × 1024 × 1024 bytes, matching the storage bucket limit", () => {
    expect(MAX_VOUCHER_BYTES).toBe(5_242_880);
  });
});
