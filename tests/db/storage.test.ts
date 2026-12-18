// Voucher bucket: private, BR-024 limits, unreadable without the service role.
import { afterAll, describe, expect, test } from "vitest";
import { anonClient, serviceClient } from "./helpers";

const objectPath = `rls-test/${crypto.randomUUID()}.pdf`;
const service = serviceClient();

afterAll(async () => {
  await service.storage.from("vouchers").remove([objectPath]);
});

describe("vouchers bucket", () => {
  test("exists, is private and enforces BR-024 (JPG/PNG/PDF, 5 MB)", async () => {
    const { data, error } = await service.storage.getBucket("vouchers");
    expect(error).toBeNull();
    expect(data?.public).toBe(false);
    expect(data?.file_size_limit).toBe(5 * 1024 * 1024);
    expect([...(data?.allowed_mime_types ?? [])].sort()).toEqual(["application/pdf", "image/jpeg", "image/png"]);
  });

  test("anon cannot upload", async () => {
    const { error } = await anonClient().storage.from("vouchers").upload(`rls-test/${crypto.randomUUID()}.pdf`, new Blob(["%PDF-1.4"], { type: "application/pdf" }));
    expect(error).not.toBeNull();
  });

  test("anon cannot read an object; the server can, and can issue a signed URL", async () => {
    const up = await service.storage.from("vouchers").upload(objectPath, new Blob(["%PDF-1.4 test"], { type: "application/pdf" }));
    expect(up.error).toBeNull();

    const anonDownload = await anonClient().storage.from("vouchers").download(objectPath);
    expect(anonDownload.data).toBeNull();
    expect(anonDownload.error).not.toBeNull();

    const publicUrl = service.storage.from("vouchers").getPublicUrl(objectPath).data.publicUrl;
    expect((await fetch(publicUrl)).ok).toBe(false); // private bucket: public URL does not work

    const signed = await service.storage.from("vouchers").createSignedUrl(objectPath, 60);
    expect(signed.error).toBeNull();
    expect((await fetch(signed.data!.signedUrl)).ok).toBe(true);
  });

  test("rejects a disallowed file type", async () => {
    const { error } = await service.storage.from("vouchers").upload(`rls-test/${crypto.randomUUID()}.txt`, new Blob(["hello"], { type: "text/plain" }));
    expect(error).not.toBeNull();
  });
});
