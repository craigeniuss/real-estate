"use client";

import { useEffect } from "react";
import { recordPublicView } from "@/lib/record-view";

export function RecordPublicView({ slug }: { slug: string }) {
  useEffect(() => {
    void recordPublicView(slug);
  }, [slug]);
  return null;
}
