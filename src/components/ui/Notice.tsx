import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

// StateBlock notice (kc-notice). Errors are role="alert" (announced at once); info and success are
// role="status" (polite). Colour is never the only cue: each tone has its own icon and wording.

type Tone = "info" | "error" | "ok";
const ICON: Record<Tone, IconName> = { info: "alert", error: "alert", ok: "check" };

export function Notice({ tone = "info", title, children, icon }: { tone?: Tone; title: ReactNode; children?: ReactNode; icon?: IconName }) {
  const cls = tone === "info" ? "kc-notice" : `kc-notice kc-notice-${tone}`;
  return (
    <div className={cls} role={tone === "error" ? "alert" : "status"}>
      <Icon name={icon ?? ICON[tone]} size={20} strokeWidth={2} />
      <div>
        <b>{title}</b>
        {children}
      </div>
    </div>
  );
}
