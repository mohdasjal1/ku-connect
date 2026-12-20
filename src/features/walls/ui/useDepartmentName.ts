"use client";

import { useEffect, useState } from "react";
import { plainDepartment } from "@/features/people/ui/BatchHeader";
import { api } from "@/lib/api-client";

// The student's department as the walls show it ("Computer Science"): /api/me carries only the short
// name ("UBIT"), so read the public structure list once per page.

type Structure = { faculties: { departments: { id: string; name: string }[] }[] };

export function useDepartmentName(id: string | null | undefined): string | null {
  const [name, setName] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    void api<Structure>("/api/structure").then((r) => {
      if (!alive || !r.ok) return;
      const d = r.data.faculties.flatMap((f) => f.departments).find((x) => x.id === id);
      if (d) setName({ id, name: plainDepartment(d.name) });
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return name && name.id === id ? name.name : null;
}
