import Link from "next/link";
import { StateBlock } from "./StateBlock";

// S25 "You don't have access" (AC4, AC24; Q-06b approved default): lock icon in a green-soft circle,
// title, one line, "Go to Home". Shown inside the normal app shell.
export const NO_ACCESS_LINES = {
  department: "This wall is only for students of that department.",
  admin: "Admin pages are only for the KU Connect admin.",
} as const;

export function NoAccess({ reason }: { reason: keyof typeof NO_ACCESS_LINES }) {
  return (
    <StateBlock
      icon="lock"
      title="You don't have access"
      line={NO_ACCESS_LINES[reason]}
      actions={
        <Link href="/home" className="kc-btn kc-btn-primary">
          Go to Home
        </Link>
      }
    />
  );
}
