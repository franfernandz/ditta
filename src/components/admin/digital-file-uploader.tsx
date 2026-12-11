"use client";

import { useRef, useState } from "react";
import { FileUp, Loader2, Trash2, Upload } from "lucide-react";
import {
  DIGITAL_ACCEPT,
  DIGITAL_HELP,
  validateDigitalFile,
} from "@/lib/digital-files";

export interface DigitalFileValue {
  name: string;
  path: string;
  size: number;
  type: string;
}

interface Props {
  value: DigitalFileValue | null;
  onChange: (value: DigitalFileValue | null) => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DigitalFileUploader({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File) {
    setError(null);

    const validationError = validateDigitalFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/uploads/digital", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as {
        path?: string;
        name?: string;
        size?: number;
        type?: string;
        error?: string;
      };

      if (!response.ok || !data.path || !data.name) {
        setError(data.error ?? "No pudimos subir el archivo.");
        return;
      }

      onChange({
        name: data.name,
        path: data.path,
        size: data.size ?? file.size,
        type: data.type ?? file.type,
      });
    } catch {
      setError("Error de red al subir el archivo.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="rounded-xl border border-neutral-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium">
            <FileUp className="h-4 w-4" />
            Archivo digital
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">{DIGITAL_HELP}</p>
        </div>
        {value ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
            aria-label="Quitar archivo digital"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {value ? (
        <div className="mt-3 rounded-lg bg-neutral-50 px-3 py-2 text-sm">
          <p className="break-all font-medium text-neutral-800">
            {value.name}
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">
            {formatSize(value.size)}
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-2 text-xs font-semibold text-neutral-700 underline"
          >
            Reemplazar archivo
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="btn-ghost mt-3 w-full"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          {uploading ? "Subiendo…" : "Subir archivo"}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={DIGITAL_ACCEPT}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onFile(file);
        }}
      />

      {error ? (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
