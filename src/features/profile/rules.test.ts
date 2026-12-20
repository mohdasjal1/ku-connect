import { describe, expect, test } from "vitest";
import { decideProgramChange, PROGRAM_LOCKED_MESSAGE } from "./rules";

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("decideProgramChange (BR-002)", () => {
  test("first change to another batch is allowed", () => {
    expect(decideProgramChange({ batchChanged: false, currentBatchId: A }, B)).toEqual({ ok: true });
  });

  test("after one change: 422 PROGRAM_LOCKED, whatever the target", () => {
    expect(decideProgramChange({ batchChanged: true, currentBatchId: A }, B)).toEqual({ ok: false, status: 422, code: "PROGRAM_LOCKED", message: PROGRAM_LOCKED_MESSAGE });
    expect(decideProgramChange({ batchChanged: true, currentBatchId: A }, null)).toMatchObject({ code: "PROGRAM_LOCKED" });
  });

  test("a combination with no batch is a 400", () => {
    expect(decideProgramChange({ batchChanged: false, currentBatchId: A }, null)).toEqual({
      ok: false,
      status: 400,
      code: "VALIDATION",
      message: "Choose a program and intake year from the list.",
    });
  });

  test("choosing the current batch is a 400 and does not use up the change", () => {
    expect(decideProgramChange({ batchChanged: false, currentBatchId: A }, A)).toEqual({ ok: false, status: 400, code: "VALIDATION", message: "That's already your program." });
  });

  test("copy of the locked message", () => {
    expect(PROGRAM_LOCKED_MESSAGE).toBe("You've used your one change. Contact the admin if something is wrong.");
  });
});
