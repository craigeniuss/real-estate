"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { recordPropertyPhotos } from "@/lib/actions";
import { assertPropertyPhotoFile } from "@/lib/property-photo-files";
import {
  removeUploadedPropertyPhotos,
  uploadPropertyPhotosToStorage,
} from "@/lib/property-photo-upload";
import type { Property } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/field";

function imageFiles(list: FileList | File[]) {
  return Array.from(list).filter((file) => file.type.startsWith("image/") && file.size > 0);
}

export function PropertyPhotoDropzone({
  properties,
  propertyId,
  lockProperty = false,
}: {
  properties: Pick<Property, "id" | "address">[];
  propertyId?: string;
  lockProperty?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedId, setSelectedId] = useState(propertyId ?? properties[0]?.id ?? "");
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: File[]) {
    const images = imageFiles(files);
    if (!selectedId) {
      setError("Choose a property before uploading photos.");
      return;
    }
    if (images.length === 0) {
      setError("Drop or choose at least one image.");
      return;
    }
    setPending(true);
    setError(null);
    setMessage(null);
    let uploadedPaths: string[] = [];
    try {
      for (const file of images) assertPropertyPhotoFile(file);
      uploadedPaths = await uploadPropertyPhotosToStorage(selectedId, images);
      await recordPropertyPhotos(selectedId, uploadedPaths);
      setMessage(
        images.length === 1 ? "Photo uploaded." : `${images.length} photos uploaded.`,
      );
      router.refresh();
    } catch (caught) {
      try {
        await removeUploadedPropertyPhotos(uploadedPaths);
      } catch {
        // Keep the original upload error if cleanup fails.
      }
      setError(caught instanceof Error ? caught.message : "Photo upload failed.");
    } finally {
      setPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="grid gap-3">
      {lockProperty ? null : (
        <Field label="Property" htmlFor="photo-property">
          <Select
            id="photo-property"
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
            disabled={properties.length === 0 || pending}
          >
            {properties.length === 0 ? <option value="">No properties yet</option> : null}
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.address}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <div
        className={`grid gap-3 rounded-xl border border-dashed p-6 text-center ${
          dragging ? "border-primary bg-muted" : "border-border bg-background"
        }`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          if (event.currentTarget.contains(event.relatedTarget as Node)) return;
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void upload(Array.from(event.dataTransfer.files));
        }}
      >
        <p className="font-semibold text-foreground">Drag and drop property photos here</p>
        <p className="text-sm text-muted-foreground">
          Images upload to the selected property. Each file must be 8 MB or smaller.
        </p>
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            disabled={pending || properties.length === 0}
            onClick={() => inputRef.current?.click()}
          >
            {pending ? "Uploading…" : "Choose images"}
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) void upload(Array.from(event.target.files));
          }}
        />
      </div>

      {message ? <p className="text-sm text-foreground">{message}</p> : null}
      {error ? <p className="text-sm font-semibold text-foreground">{error}</p> : null}
    </div>
  );
}
