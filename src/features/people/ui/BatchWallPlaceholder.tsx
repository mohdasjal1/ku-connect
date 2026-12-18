"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StateBlock } from "@/components/shell/StateBlock";
import { api } from "@/lib/api-client";
import type { BatchInfo, BatchMembersResponse } from "../types";
import { BatchHeader } from "./BatchHeader";

// PLACEHOLDER for the S06 batch wall until T-06. Shows the real batch header so the Batchmates tab works.
export function BatchWallPlaceholder() {
  const [batch, setBatch] = useState<BatchInfo | null>(null);
  useEffect(() => {
    void api<BatchMembersResponse>("/api/batch/members?limit=1").then((r) => r.ok && setBatch(r.data.batch));
  }, []);
  return (
    <div className="kc-page kc-page-batch" data-placeholder="T-06">
      <BatchHeader batch={batch} tab="wall" />
      <StateBlock
        icon="walls"
        title="Your batch wall is coming"
        headingLevel={2}
        line="Posts from your batch will show here. Meanwhile, say hello to your batchmates."
        actions={
          <Link href="/batch/members" className="kc-btn kc-btn-primary">
            See batchmates
          </Link>
        }
      />
    </div>
  );
}