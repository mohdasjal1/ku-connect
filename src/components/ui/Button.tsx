import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

// Button (design-system component, kc-btn). One primary per view; labels start with a verb.
// Loading state: disabled, aria-busy, spinner + loading label ("Logging in…"), width kept by the layout.

export type ButtonVariant = "primary" | "outlined" | "ghost" | "danger";
type Common = { variant?: ButtonVariant; size?: "default" | "sm"; block?: boolean };

export function buttonClass({ variant = "outlined", size = "default", block = false }: Common, extra?: string) {
  return [
    "kc-btn",
    variant !== "outlined" && `kc-btn-${variant}`,
    size === "sm" && "kc-btn-sm",
    block && "kc-btn-block",
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

type ButtonProps = Common &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    loading?: boolean;
    loadingLabel?: ReactNode;
  };

export function Button({ variant, size, block, loading = false, loadingLabel, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, block }, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <>
          <span className="kc-spin" aria-hidden="true" />
          {loadingLabel ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}

type ButtonLinkProps = Common & ComponentProps<typeof Link>;

export function ButtonLink({ variant, size, block, className, ...rest }: ButtonLinkProps) {
  return <Link className={buttonClass({ variant, size, block }, className)} {...rest} />;
}
