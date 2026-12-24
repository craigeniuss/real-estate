"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyRecruitingLink() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}/recruiting`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const field = document.createElement("textarea");
      field.value = url;
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button type="button" variant="outline" onClick={copy}>
      {copied ? "Link copied" : "Copy recruiting link"}
    </Button>
  );
}
