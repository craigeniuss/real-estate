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
      <div>
        <div className="flex flex-wrap justify-center gap-2">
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
