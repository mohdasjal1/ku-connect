import type { ReactNode } from "react";
import type { IconName } from "@/components/ui/Icon";
import { StateBlock } from "./StateBlock";

// PLACEHOLDER (T-04): a Phase-1 page whose feature task has not landed yet, so every tab opens a real
// page instead of a 404. Each use names the task that replaces it. Not the S19 "Coming soon" page: these
// features ARE in the first release.
export function Placeholder({ title, icon, task, children }: { title: string; icon: IconName; task: string; children?: ReactNode }) {
  return (
    <div data-placeholder={task}>
      <StateBlock icon={icon} title={title} line="This part of KU Connect is being built right now. Check back soon." actions={children} />
    </div>
  );
}
