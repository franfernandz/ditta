"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import {
  IMAGE_ACCEPT,
  IMAGE_HELP,
  validateImageFile,
} from "@/lib/images";

interface Props {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  help?: string;
  /** En "deferred" solo se previsualiza; el formulario sube el archivo al guardar. */
  mode?: "upload" | "deferred";
  onDeferredFile?: (file: File | null) => void;
}

export function ImageUploader({
  value,
  onChange,
  label = "Imagen",
  help = IMAGE_HELP,
  mode = "upload",
  onDeferredFile,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shown = preview ?? (value || null);

  function resetInput() {
    if (inputRef.current) inputRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  }

  async function onFile(file: File | null) {
    setError(null);
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      resetInput();
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    if (mode === "deferred") {
      onDeferredFile?.(file);
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body });
      const data = (await response.json()) as { url?: string; error?: string };

      if (!response.ok || !data.url) {
        setError(data.error ?? "No pudimos subir la imagen.");
        setPreview(null);
        return;
      }

      onChange(data.url);
    } catch {
      setError("Error de red al subir la imagen. Intentá de nuevo.");
      setPreview(null);
    } finally {
      setUploading(false);
      resetInput();
    }
  }

  function remove() {
    setPreview(null);
    setError(null);
    onChange("");
    onDeferredFile?.(null);
    resetInput();
  }

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="Vista previa" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6 text-neutral-300" />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="btn-ghost cursor-pointer text-xs">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {shown ? "Reemplazar archivo" : "Subir desde el dispositivo"}
            <input
              ref={inputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              className="sr-only"
              disabled={uploading}
              onChange={(event) => onFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            disabled={uploading}
            className="btn-ghost text-xs"
          >
            <Camera className="h-4 w-4" />
            Tomar foto
          </button>
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            disabled={uploading}
            onChange={(event) => onFile(event.target.files?.[0] ?? null)}
          />
          {shown ? (
            <button
              type="button"
              onClick={remove}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Quitar imagen
            </button>
          ) : null}
        </div>
      </div>

      <p className="mt-1.5 text-xs text-neutral-500">{help}</p>

      {error ? (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
