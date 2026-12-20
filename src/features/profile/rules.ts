// BR-002: a student may change department, program or intake once. Old posts stay on the old walls.

export const PROGRAM_LOCKED_MESSAGE = "You've used your one change. Contact the admin if something is wrong.";

export type ProgramChangeDecision =
  | { ok: true }
  | { ok: false; status: 400 | 422; code: "VALIDATION" | "PROGRAM_LOCKED"; message: string };

/** `targetBatchId` is the batch the chosen department/program/intake points to, or null if none exists. */
export function decideProgramChange(me: { batchChanged: boolean; currentBatchId: string | null }, targetBatchId: string | null): ProgramChangeDecision {
  if (me.batchChanged) return { ok: false, status: 422, code: "PROGRAM_LOCKED", message: PROGRAM_LOCKED_MESSAGE };
  if (!targetBatchId) return { ok: false, status: 400, code: "VALIDATION", message: "Choose a program and intake year from the list." };
  if (targetBatchId === me.currentBatchId) return { ok: false, status: 400, code: "VALIDATION", message: "That's already your program." };
  return { ok: true };
}
