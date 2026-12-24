"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { contactTagKey, normalizeContactTag } from "@/lib/board";

export function ContactTagsCell({
  label,
  tags,
  options,
  ready = true,
  onSave,
}: {
  label: string;
  tags: string[];
  options: string[];
  ready?: boolean;
  onSave: (tags: string[]) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState(tags);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const active = open ? draft : tags;
  const needle = query.trim().toLowerCase();
  const available = [...new Set([...options, ...active])].sort((a, b) => a.localeCompare(b));
  const filtered = needle
    ? available.filter((name) => name.toLowerCase().includes(needle))
    : available;
  const typed = normalizeContactTag(query);
  const canCreate =
    Boolean(typed) &&
    typed.length <= 40 &&
    !available.some((name) => contactTagKey(name) === contactTagKey(typed));

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function save(next: string[]) {
    setDraft(next);
    setPending(true);
    try {
      await onSave(next);
    } catch {
      setDraft(tags);
    } finally {
      setPending(false);
    }
  }

  async function toggle(name: string) {
    const key = contactTagKey(name);
    const next = active.some((item) => contactTagKey(item) === key)
      ? active.filter((item) => contactTagKey(item) !== key)
      : [...active, name];
    await save(next);
  }

  async function addTyped() {
    if (!canCreate) return;
    setQuery("");
    await save([...active, typed]);
  }

  function onInputKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      if (canCreate) {
        void addTyped();
        return;
      }
      const match = filtered.find((name) => contactTagKey(name) === contactTagKey(typed));
      if (match) void toggle(match);
    }
  }

  return (
    <div ref={rootRef} className="relative h-11">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        disabled={pending || !ready}
        onClick={() => {
          setDraft(tags);
          setQuery("");
          setOpen((value) => !value);
        }}
        className="flex h-11 w-full items-center gap-1 truncate px-2 text-left text-sm hover:bg-[#f5f6f8] disabled:cursor-not-allowed"
      >
        {active.length > 0 ? (
          active.map((name) => (
            <span
              key={name}
              className="max-w-[7.5rem] truncate rounded bg-[#eceff8] px-1.5 py-0.5 text-xs text-[#323338]"
            >
              {name}
            </span>
          ))
        ) : (
          <span className="text-[#c5c7d0]">—</span>
        )}
      </button>
      {open ? (
        <div className="absolute left-0 z-30 mt-1 w-56 rounded-md border border-[#d0d4e4] bg-white py-1 shadow-lg">
          <div className="px-2 pb-1">
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onInputKey}
              placeholder="Search or add a tag"
              aria-label={`${label} search`}
              className="h-8 w-full rounded border border-[#d0d4e4] px-2 text-sm outline-none focus:border-[#0073ea]"
            />
          </div>
          <div className="max-h-48 overflow-auto">
            {filtered.map((name) => {
              const checked = active.some((item) => contactTagKey(item) === contactTagKey(name));
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => void toggle(name)}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-[#f5f6f8]"
                >
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${
                      checked ? "border-[#0073ea] bg-[#0073ea] text-white" : "border-[#c5c7d0]"
                    }`}
                  >
                    {checked ? "✓" : ""}
                  </span>
                  <span className="truncate">{name}</span>
                </button>
              );
            })}
            {canCreate ? (
              <button
                type="button"
                onClick={() => void addTyped()}
                className="flex w-full px-3 py-1.5 text-left text-sm text-[#0073ea] hover:bg-[#f5f6f8]"
              >
                Add “{typed}”
              </button>
            ) : null}
            {filtered.length === 0 && !canCreate ? (
              <p className="px-3 py-2 text-xs text-[#676879]">Type a tag name to add it.</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
