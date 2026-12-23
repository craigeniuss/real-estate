"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

function subscribe() {
  return () => {};
}

function currentUrl() {
  return window.location.href.split("#")[0];
}

export function ShareProperty({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  const url = useSyncExternalStore(subscribe, currentUrl, () => "");
  const encodedAddress = encodeURIComponent(address);
  const encodedUrl = encodeURIComponent(url);

  async function copy() {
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
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" onClick={copy}>
        {copied ? "Link copied" : "Copy link"}
      </Button>
      <Button asChild variant="outline">
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
        >
          Facebook
        </a>
      </Button>
      <Button asChild variant="outline">
        <a href={`mailto:?subject=${encodedAddress}&body=${encodedUrl}`}>Email</a>
      </Button>
      <Button asChild variant="outline">
        <a
          href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedAddress}`}
          target="_blank"
          rel="noreferrer"
        >
          Share
        </a>
      </Button>
    </div>
  );
}
