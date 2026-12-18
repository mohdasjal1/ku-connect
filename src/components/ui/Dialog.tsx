"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

// Dialog (design-system Dialog; T-01 component added in T-09 for S12 "Block confirm").
// Native <dialog> + showModal(): focus moves in and is trapped, Escape closes, the page behind is inert,
// and focus returns to the opener on close.
export function Dialog({
  open,
  onClose,
  title,
  children,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      if (typeof d.showModal === "function") d.showModal();
      else d.setAttribute("open", ""); // jsdom and very old browsers
    }
    if (!open && d.open) {
      if (typeof d.close === "function") d.close();
      else d.removeAttribute("open");
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="kc-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // click on the backdrop
      }}
    >
      <div className="kc-dialog-body">
        <h2 id={titleId} className="kc-h2">
          {title}
        </h2>
        {children}
        <div className="kc-dialog-actions">{actions}</div>
      </div>
    </dialog>
  );
}
