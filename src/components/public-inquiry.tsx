"use client";

import { useState } from "react";
import { PublicLeadForm } from "@/components/public-lead-form";
import { Button } from "@/components/ui/button";

export function PublicInquiry({
  slug,
  phone,
}: {
  slug: string;
  phone: string | null;
}) {
  const [intent, setIntent] = useState<"showing" | "info">("showing");
  const tel = phone?.replace(/[^\d+]/g, "") ?? "";

  return (
    <div className="grid gap-4">
      <div className="sticky top-0 z-30 -mx-4 border-b border-[#e4ddd2] bg-[#f7f5f1]/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setIntent("showing")}>
            Schedule a Showing
          </Button>
          <Button type="button" variant="outline" onClick={() => setIntent("info")}>
            Request More Info
          </Button>
          {tel ? (
            <Button asChild variant="accent">
              <a href={`tel:${tel}`}>Call {phone}</a>
            </Button>
          ) : null}
        </div>
      </div>
      <PublicLeadForm slug={slug} intent={intent} />
    </div>
  );
}
