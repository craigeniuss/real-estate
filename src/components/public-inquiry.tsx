"use client";

import { useEffect, useState } from "react";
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

  useEffect(() => {
    function openShowingForm() {
      if (window.location.hash === "#showing") {
        setIntent("showing");
        document.getElementById("showing")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    openShowingForm();
    window.addEventListener("hashchange", openShowingForm);
    return () => window.removeEventListener("hashchange", openShowingForm);
  }, []);

  return (
    <div id="showing" className="grid scroll-mt-20 gap-4">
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
