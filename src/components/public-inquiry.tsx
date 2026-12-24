"use client";

import { useEffect, useState } from "react";
import { PublicLeadForm } from "@/components/public-lead-form";
import { Button } from "@/components/ui/button";
import { LISTING_CALL_LABEL, LISTING_CALL_TEL } from "@/lib/listing-contact";

export function PublicInquiry({ slug }: { slug: string }) {
  const [intent, setIntent] = useState<"showing" | "info">("showing");

  useEffect(() => {
    function openLeadForm() {
      const hash = window.location.hash;
      if (hash !== "#showing" && hash !== "#info") return;
      setIntent(hash === "#info" ? "info" : "showing");
      document.getElementById("showing")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    openLeadForm();
    window.addEventListener("hashchange", openLeadForm);
    return () => window.removeEventListener("hashchange", openLeadForm);
  }, []);

  return (
    <div
      id="showing"
      className="scroll-mt-20 scroll-mb-28 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:scroll-mb-0 md:p-7"
    >
      <h3 className="text-xl font-black text-black md:text-2xl">
        {intent === "showing" ? "Schedule a showing" : "Request more info"}
      </h3>
      <p className="mt-2 text-sm leading-6 text-neutral-600">
        Send a note and the listing team will follow up.
      </p>
      <div id="info" className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button
          type="button"
          size="lg"
          className="w-full sm:w-auto"
          variant={intent === "showing" ? "default" : "outline"}
          onClick={() => setIntent("showing")}
        >
          Schedule a Showing
        </Button>
        <Button
          type="button"
          size="lg"
          className="w-full sm:w-auto"
          variant={intent === "info" ? "default" : "outline"}
          onClick={() => setIntent("info")}
        >
          Request More Info
        </Button>
        <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
          <a href={`tel:${LISTING_CALL_TEL}`}>Call {LISTING_CALL_LABEL}</a>
        </Button>
      </div>
      <div className="mt-6 text-left">
        <PublicLeadForm slug={slug} intent={intent} />
      </div>
    </div>
  );
}
