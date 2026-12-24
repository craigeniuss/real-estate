"use client";

import { useEffect, useRef, useState } from "react";
import { CONTACT_TYPES, type ContactType } from "@/lib/constants";

export function ContactTypesCell({
  label,
  types,
  ready = true,
  onSave,
}: {
  label: string;
  types: ContactType[];
  ready?: boolean;
  onSave: (types: ContactType[]) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState(types);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = open ? draft : types;

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function toggle(type: ContactType) {
    const next = active.includes(type) ? active.filter((item) => item !== type) : [...active, type];
    setDraft(next);
    setPending(true);
    try {
      await onSave(next);
    } finally {
      setPending(false);
    }
  }

  if (!ready) {
    return <p className="px-2 text-xs text-[#676879]">Run CRM field SQL</p>;
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        disabled={pending}
        className="flex min-h-11 w-full flex-wrap items-center gap-1 px-2 py-1 text-left"
        onClick={() => {
          setDraft(types);
          setOpen((value) => !value);
        }}
      >
        {active.length === 0 ? (
          <span className="text-xs text-[#c5c7d0]">Add type</span>
        ) : (
          active.map((type) => (
            <span
              key={type}
              className="rounded-full bg-[#007eb5]/15 px-2 py-0.5 text-[11px] font-semibold text-[#323338]"
            >
              {type}
            </span>
          ))
        )}
      </button>
      {open ? (
        <div className="absolute left-0 z-30 mt-1 w-56 rounded-md border border-[#d0d4e4] bg-white p-2 shadow-md">
          <div className="grid gap-1">
            {CONTACT_TYPES.map((type) => (
              <label key={type} className="flex items-center gap-2 rounded px-1 py-1 text-sm hover:bg-[#f6f7fb]">
                <input
                  type="checkbox"
                  checked={active.includes(type)}
                  onChange={() => {
                    void toggle(type);
                  }}
                />
                {type}
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
