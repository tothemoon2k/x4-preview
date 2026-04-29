"use client";

import { useCallback, useState } from "react";
import { disposeEpub, loadEpub, type LoadedEpub } from "@/lib/epub-loader";
import PreviewFrame from "@/components/PreviewFrame";

export default function Home() {
  const [epub, setEpub] = useState<LoadedEpub | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      if (epub) disposeEpub(epub);
      const loaded = await loadEpub(file);
      setEpub(loaded);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load EPUB");
    } finally {
      setLoading(false);
    }
  }, [epub]);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) void handleFile(file);
  }, [handleFile]);

  const reset = useCallback(() => {
    if (epub) disposeEpub(epub);
    setEpub(null);
    setError(null);
  }, [epub]);

  return (
    <main className="flex flex-1 flex-col items-center px-6 py-8 gap-6">
      <header className="w-full max-w-5xl flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">X4 EPUB Preview</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            See how an EPUB renders on the Xteink X4 (CrossPoint firmware) before transferring it.
          </p>
        </div>
        {epub && (
          <button
            onClick={reset}
            className="rounded border border-zinc-300 dark:border-zinc-700 px-3 py-1 text-sm hover:bg-zinc-200 dark:hover:bg-zinc-800"
          >
            Load another
          </button>
        )}
      </header>

      {!epub && (
        <div
          onDrop={onDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          className={`mt-12 flex w-full max-w-xl flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-8 py-20 text-center transition-colors ${
            dragOver
              ? "border-zinc-900 bg-zinc-200 dark:border-zinc-100 dark:bg-zinc-800"
              : "border-zinc-300 dark:border-zinc-700"
          }`}
        >
          <p className="text-lg font-medium">Drop an EPUB file here</p>
          <p className="text-sm text-zinc-500">or</p>
          <label className="cursor-pointer rounded-full bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300">
            Choose file
            <input
              type="file"
              accept=".epub,application/epub+zip"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />
          </label>
          {loading && <p className="text-sm text-zinc-500">Loading…</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
      )}

      {epub && (
        <>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-xl text-center">
            <span className="font-medium">{epub.title}</span> · {epub.chapters.length} chapters · use ← → keys to page
          </p>
          <PreviewFrame chapters={epub.chapters} language={epub.language} />
        </>
      )}
    </main>
  );
}
