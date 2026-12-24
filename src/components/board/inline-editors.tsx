"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  BOARD_COLUMN_TYPE_LABELS,
  BOARD_COLUMN_TYPES,
  type BoardColumnType,
} from "@/lib/board";
import { cn } from "@/lib/utils";

export function BoardCell({
  children,
  className,
  sticky = false,
  itemCol,
}: {
  children?: ReactNode;
  className?: string;
  sticky?: boolean;
  itemCol?: boolean;
}) {
  const wide = itemCol ?? sticky;
  return (
    <td
      className={cn(
        "h-11 border-b border-r border-[#e6e9ef] bg-white px-0 align-middle text-sm text-[#323338] last:border-r-0",
        wide && "board-item-col",
        sticky && "sticky left-0 z-10 overflow-hidden bg-white shadow-[1px_0_0_#e6e9ef]",
        className,
      )}
    >
      {children}
    </td>
  );
}

export function TextCell({
  value,
  label,
  placeholder = "—",
  type = "text",
  display,
  onSave,
}: {
  value: string;
  label: string;
  placeholder?: string;
  type?: "text" | "email" | "number" | "date" | "tel";
  display?: ReactNode;
  onSave: (next: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  async function commit() {
    if (pending) return;
    if (draft === value) {
      setEditing(false);
      return;
    }
    setPending(true);
    try {
      await onSave(draft);
      setEditing(false);
    } catch {
      setDraft(value);
      setEditing(false);
    } finally {
      setPending(false);
    }
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void commit();
    }
    if (event.key === "Escape") {
      setDraft(value);
      setEditing(false);
    }
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        aria-label={label}
        type={type}
        value={draft}
        disabled={pending}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => void commit()}
        onKeyDown={onKey}
        className="h-11 w-full bg-[#cce5ff] px-2 text-sm text-[#323338] outline-none"
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={`Edit ${label}`}
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      className="flex h-11 w-full items-center truncate px-2 text-left hover:bg-[#f5f6f8]"
    >
      {display ?? (value ? value : <span className="text-[#c5c7d0]">{placeholder}</span>)}
    </button>
  );
}

export function StatusCell({
  value,
  label,
  options,
  onSave,
}: {
  value: string;
  label: string;
  options: { value: string; label: string; color: string }[];
  onSave: (next: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function choose(next: string) {
    if (next === value) {
      setOpen(false);
      return;
    }
    setPending(true);
    try {
      await onSave(next);
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <div ref={rootRef} className="relative h-11">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        disabled={pending}
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 w-full items-center justify-center px-2 text-sm font-semibold text-white"
        style={{ background: current?.color ?? "#c4c4c4" }}
      >
        {current?.label ?? value}
      </button>
      {open ? (
        <div
          id={listId}
          role="listbox"
          className="absolute left-1/2 z-30 mt-1 w-44 -translate-x-1/2 overflow-hidden rounded-md border border-[#d0d4e4] bg-white py-1 shadow-lg"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => void choose(option.value)}
              className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-[#f5f6f8]"
            >
              <span
                className="h-6 flex-1 rounded-sm px-2 text-center text-xs font-semibold leading-6 text-white"
                style={{ background: option.color }}
              >
                {option.label}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function NotesCell({
  value,
  count,
  label,
  onSave,
}: {
  value: string;
  count: number;
  label: string;
  onSave: (next: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  async function commit() {
    if (pending) return;
    if (draft.trim() === value.trim()) {
      setEditing(false);
      return;
    }
    setPending(true);
    try {
      await onSave(draft);
      setEditing(false);
    } catch {
      setDraft(value);
      setEditing(false);
    } finally {
      setPending(false);
    }
  }

  if (editing) {
    return (
      <textarea
        ref={inputRef}
        aria-label={label}
        value={draft}
        disabled={pending}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void commit();
          }
          if (event.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
        }}
        className="h-20 w-full resize-none bg-[#cce5ff] px-2 py-1 text-sm text-[#323338] outline-none"
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={`Edit ${label}`}
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      className="flex h-11 w-full items-center truncate px-2 text-left hover:bg-[#f5f6f8]"
    >
      {value ? (
        <span className="truncate">
          {value}
          {count > 1 ? <span className="ml-1 text-xs text-[#676879]">· {count} notes</span> : null}
        </span>
      ) : (
        <span className="text-[#c5c7d0]">—</span>
      )}
    </button>
  );
}

export function LinkPickerCell({
  label,
  selectedIds,
  options,
  emptyLabel = "—",
  onSave,
}: {
  label: string;
  selectedIds: string[];
  options: { id: string; label: string }[];
  emptyLabel?: string;
  onSave: (ids: string[]) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState(selectedIds);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.filter((option) => selectedIds.includes(option.id));
  const activeIds = open ? draft : selectedIds;

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, selectedIds]);

  async function toggle(id: string) {
    const next = activeIds.includes(id) ? activeIds.filter((item) => item !== id) : [...activeIds, id];
    setDraft(next);
    setPending(true);
    try {
      await onSave(next);
    } finally {
      setPending(false);
    }
  }

  return (
    <div ref={rootRef} className="relative h-11">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        disabled={pending}
        onClick={() => {
          setDraft(selectedIds);
          setOpen((value) => !value);
        }}
        className="flex h-11 w-full items-center gap-1 truncate px-2 text-left text-sm hover:bg-[#f5f6f8]"
      >
        {selected.length > 0 ? (
          selected.map((item) => (
            <span
              key={item.id}
              className="max-w-[7.5rem] truncate rounded bg-[#eceff8] px-1.5 py-0.5 text-xs text-[#323338]"
            >
              {item.label}
            </span>
          ))
        ) : (
          <span className="text-[#c5c7d0]">{emptyLabel}</span>
        )}
      </button>
      {open ? (
        <div className="absolute left-0 z-30 mt-1 max-h-56 w-56 overflow-auto rounded-md border border-[#d0d4e4] bg-white py-1 shadow-lg">
          {options.length === 0 ? (
            <p className="px-3 py-2 text-xs text-[#676879]">Nothing to link yet.</p>
          ) : (
            options.map((option) => {
              const checked = activeIds.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => void toggle(option.id)}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-[#f5f6f8]"
                >
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${
                      checked ? "border-[#0073ea] bg-[#0073ea] text-white" : "border-[#c5c7d0]"
                    }`}
                  >
                    {checked ? "✓" : ""}
                  </span>
                  <span className="truncate">{option.label}</span>
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}

export function AddItemRow({
  colSpan,
  placeholder,
  accent,
  onAdd,
}: {
  colSpan: number;
  placeholder: string;
  accent: string;
  onAdd: (value: string) => Promise<void>;
}) {
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);

  async function submit() {
    const next = value.trim();
    if (!next || pending) return;
    setPending(true);
    try {
      await onAdd(next);
      setValue("");
    } finally {
      setPending(false);
    }
  }

  return (
    <tr>
      <td
        className="board-item-col sticky left-0 z-10 border-b border-r border-[#e6e9ef] bg-white p-0 shadow-[1px_0_0_#e6e9ef]"
        style={{ boxShadow: `inset 6px 0 0 ${accent}` }}
      >
        <form
          className="flex items-center"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <span className="px-3 text-lg leading-none text-[#c5c7d0]">+</span>
          <input
            value={value}
            disabled={pending}
            onChange={(event) => setValue(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="h-11 min-w-0 flex-1 bg-transparent pr-3 text-sm text-[#323338] outline-none placeholder:text-[#c5c7d0]"
          />
        </form>
      </td>
      <td colSpan={colSpan - 1} className="border-b border-[#e6e9ef] bg-white" />
    </tr>
  );
}

export function AddColumnHeader({
  ready = true,
  typesReady = true,
  onAdd,
}: {
  ready?: boolean;
  typesReady?: boolean;
  onAdd: (name: string, type: BoardColumnType) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<BoardColumnType>("text");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLTableCellElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setError(null);
      }
    }
    window.addEventListener("mousedown", onPointer);
    return () => window.removeEventListener("mousedown", onPointer);
  }, [open]);

  async function submit() {
    const next = name.trim();
    if (!next || pending) return;
    setPending(true);
    setError(null);
    try {
      await onAdd(next, typesReady ? type : "text");
      setName("");
      setType("text");
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not add that column.");
    } finally {
      setPending(false);
    }
  }

  return (
    <th ref={rootRef} className="relative h-9 w-[10rem] border-b border-r-0 border-[#e6e9ef] px-2 font-semibold">
      {open ? (
        <form
          className="absolute right-0 top-0 z-40 w-56 rounded-md border border-[#d0d4e4] bg-white p-2 shadow-lg"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <input
            ref={inputRef}
            value={name}
            disabled={pending}
            maxLength={40}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setName("");
                setType("text");
                setError(null);
                setOpen(false);
              }
            }}
            placeholder="Column name"
            aria-label="New column name"
            className="h-8 w-full rounded border border-[#d0d4e4] bg-white px-2 text-xs font-normal normal-case tracking-normal text-[#323338] outline-none"
          />
          {typesReady ? (
            <select
              value={type}
              disabled={pending}
              onChange={(event) => setType(event.target.value as BoardColumnType)}
              aria-label="New column type"
              className="mt-2 h-8 w-full rounded border border-[#d0d4e4] bg-white px-2 text-xs font-normal normal-case tracking-normal text-[#323338] outline-none"
            >
              {BOARD_COLUMN_TYPES.map((option) => (
                <option key={option} value={option}>
                  {BOARD_COLUMN_TYPE_LABELS[option]}
                </option>
              ))}
            </select>
          ) : null}
          <div className="mt-2 flex items-center justify-end gap-1">
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setName("");
                setType("text");
                setError(null);
                setOpen(false);
              }}
              className="rounded px-2 py-1 text-[10px] font-normal normal-case tracking-normal text-[#676879] hover:bg-[#e6e9ef]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || !name.trim()}
              className="rounded bg-[#0073ea] px-2 py-1 text-[10px] font-semibold normal-case tracking-normal text-white disabled:bg-[#c5c7d0]"
            >
              Add
            </button>
          </div>
          {error ? (
            <p className="mt-1 text-[10px] font-normal normal-case tracking-normal text-[#e2445c]">{error}</p>
          ) : null}
        </form>
      ) : (
        <button
          type="button"
          disabled={!ready}
          onClick={() => setOpen(true)}
          className="inline-flex h-7 items-center rounded px-1 text-xs font-semibold uppercase tracking-wide text-[#676879] hover:bg-[#e6e9ef] disabled:text-[#c5c7d0]"
          aria-label="Add column"
        >
          + Add column
        </button>
      )}
    </th>
  );
}

export function GroupHeaderRow({
  colSpan,
  color,
  open,
  name,
  count,
  onToggle,
}: {
  colSpan: number;
  color: string;
  open: boolean;
  name: string;
  count: number;
  onToggle: () => void;
}) {
  return (
    <tr>
      <td className="board-item-col sticky left-0 z-10 bg-[#f6f7fb] px-0 py-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 px-3 text-sm font-semibold text-[#323338]"
          aria-expanded={open}
        >
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: color }} />
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          {name}
          <span className="font-normal text-[#676879]">{count}</span>
        </button>
      </td>
      <td colSpan={colSpan - 1} className="bg-[#f6f7fb] py-2" />
    </tr>
  );
}
