"use client";

import { useRef, useState, type MouseEvent } from "react";
import type { BoardColumnType } from "@/lib/board";
import { parseBoardColumnFile, serializeBoardColumnFile } from "@/lib/board-column-files";
import {
  displayPhoneValue,
  formatBoardNumber,
  mapsHref,
  telHref,
} from "@/lib/board-column-values";
import {
  removeUploadedBoardColumnFile,
  uploadBoardColumnFileToStorage,
} from "@/lib/board-column-upload";
import { formatDate } from "@/lib/utils";
import { TextCell } from "@/components/board/inline-editors";

export function CustomColumnCell({
  type,
  value,
  label,
  columnId,
  rowId,
  fileUrl,
  onSave,
}: {
  type: BoardColumnType;
  value: string;
  label: string;
  columnId: string;
  rowId: string;
  fileUrl?: string;
  onSave: (next: string) => Promise<void>;
}) {
  if (type === "checkbox") {
    return <CheckboxCell checked={value === "true"} label={label} onSave={onSave} />;
  }
  if (type === "file") {
    return (
      <FileCell
        value={value}
        label={label}
        columnId={columnId}
        rowId={rowId}
        fileUrl={fileUrl}
        onSave={onSave}
      />
    );
  }

  const inputType =
    type === "number"
      ? "number"
      : type === "date"
        ? "date"
        : type === "phone"
          ? "tel"
          : type === "email"
            ? "email"
            : "text";

  return (
    <TextCell
      value={value}
      label={label}
      type={inputType}
      display={displayForType(type, value)}
      onSave={onSave}
    />
  );
}

function displayForType(type: BoardColumnType, value: string) {
  if (!value) return undefined;
  if (type === "number") return formatBoardNumber(value);
  if (type === "date") return formatDate(value);
  if (type === "phone") {
    const href = telHref(value);
    const text = displayPhoneValue(value);
    return href ? (
      <a
        href={href}
        className="truncate text-[#0073ea] hover:underline"
        onClick={(event) => event.stopPropagation()}
      >
        {text}
      </a>
    ) : (
      text
    );
  }
  if (type === "email") {
    return (
      <a
        href={`mailto:${value}`}
        className="truncate text-[#0073ea] hover:underline"
        onClick={(event) => event.stopPropagation()}
      >
        {value}
      </a>
    );
  }
  if (type === "link") {
    return (
      <a
        href={value}
        target="_blank"
        rel="noreferrer"
        className="truncate text-[#0073ea] hover:underline"
        onClick={(event) => event.stopPropagation()}
      >
        {value.replace(/^https?:\/\//, "")}
      </a>
    );
  }
  if (type === "address") {
    return (
      <a
        href={mapsHref(value)}
        target="_blank"
        rel="noreferrer"
        className="truncate text-[#0073ea] hover:underline"
        onClick={(event) => event.stopPropagation()}
      >
        {value}
      </a>
    );
  }
  return undefined;
}

function CheckboxCell({
  checked,
  label,
  onSave,
}: {
  checked: boolean;
  label: string;
  onSave: (next: string) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    setPending(true);
    try {
      await onSave(checked ? "" : "true");
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={checked}
      disabled={pending}
      onClick={() => void toggle()}
      className="flex h-11 w-full items-center justify-center hover:bg-[#f5f6f8]"
    >
      <span
        className={`inline-flex h-5 w-5 items-center justify-center rounded-sm border text-xs ${
          checked ? "border-[#0073ea] bg-[#0073ea] text-white" : "border-[#c5c7d0] bg-white text-transparent"
        }`}
      >
        ✓
      </span>
    </button>
  );
}

function FileCell({
  value,
  label,
  columnId,
  rowId,
  fileUrl,
  onSave,
}: {
  value: string;
  label: string;
  columnId: string;
  rowId: string;
  fileUrl?: string;
  onSave: (next: string) => Promise<void>;
}) {
  const file = parseBoardColumnFile(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(next: File | undefined) {
    if (!next || pending) return;
    setPending(true);
    setError(null);
    let uploadedPath = "";
    try {
      const uploaded = await uploadBoardColumnFileToStorage(columnId, rowId, next);
      uploadedPath = uploaded.path;
      await onSave(serializeBoardColumnFile(uploaded));
    } catch (caught) {
      if (uploadedPath) await removeUploadedBoardColumnFile(uploadedPath);
      setError(caught instanceof Error ? caught.message : "Could not upload that file.");
    } finally {
      setPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function clear(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await onSave("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove that file.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex h-11 w-full items-center gap-1 px-2">
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        aria-label={label}
        disabled={pending}
        onChange={(event) => void upload(event.target.files?.[0])}
      />
      {file ? (
        <>
          {fileUrl ? (
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 flex-1 truncate text-sm text-[#0073ea] hover:underline"
            >
              {file.name}
            </a>
          ) : (
            <span className="min-w-0 flex-1 truncate text-sm text-[#323338]">{file.name}</span>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            className="rounded px-1 text-[10px] text-[#676879] hover:bg-[#e6e9ef]"
          >
            Replace
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={(event) => void clear(event)}
            className="rounded px-1 text-[10px] text-[#676879] hover:bg-[#e6e9ef]"
            aria-label={`Remove ${file.name}`}
          >
            ×
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
          className="flex h-11 w-full items-center truncate text-left text-sm text-[#c5c7d0] hover:bg-[#f5f6f8]"
        >
          {pending ? "Uploading…" : "Upload"}
        </button>
      )}
      {error ? <span className="sr-only">{error}</span> : null}
    </div>
  );
}
