import { Icon } from "./Icon";

// Stepper (Recommendation component, S03): numbered circles, a check for done steps, aria-current on
// the current one. Status words are also given as text for screen readers.
export function Stepper({ steps, current, label = "Signup steps" }: { steps: string[]; current: number; label?: string }) {
  return (
    <ol className="kc-steps" aria-label={label}>
      {steps.map((step, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={step} className={done ? "is-done" : undefined} aria-current={now ? "step" : undefined}>
            <span className="kc-step-n" aria-hidden="true">
              {done ? <Icon name="check" size={16} strokeWidth={2.5} /> : i + 1}
            </span>
            {step}
            {done && <span className="kc-sr-only">, done</span>}
          </li>
        );
      })}
    </ol>
  );
}
