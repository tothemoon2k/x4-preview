"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { disposeEpub, loadEpub, type LoadedEpub } from "@/lib/epub-loader";

const DeviceModel = dynamic(() => import("@/components/DeviceModel"), { ssr: false });

type PageInfo = { chapterIdx: number; chapterCount: number; pageIdx: number; pageCount: number };

export default function Home() {
  const [epub, setEpub] = useState<LoadedEpub | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<PageInfo | null>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      if (epub) disposeEpub(epub);
      const loaded = await loadEpub(file);
      setEpub(loaded);
      setInfo(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load EPUB");
    } finally {
      setLoading(false);
    }
  }, [epub]);

  return (
    <main className="flex flex-1 flex-col px-6 py-6 min-h-0">
      <header className="flex items-start justify-between">
        <h1 className="text-lg font-medium tracking-tight">X4 Book Preview</h1>
        <label className="cursor-pointer rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 shadow-sm hover:bg-zinc-100">
          {loading ? "Loading…" : epub ? "Upload another" : "Upload Book"}
          <input
            type="file"
            accept=".epub,application/epub+zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = "";
            }}
          />
        </label>
      </header>

      <div className="flex flex-1 min-h-0 items-stretch justify-center">
        <DeviceModel epub={epub} onPageInfo={setInfo} />
      </div>

      <footer className="flex items-center justify-center gap-6 pb-2 font-mono text-xs text-zinc-500">
        {error && <span className="text-red-500">{error}</span>}
        {!error && epub && info && (
          <span>
            {epub.title} · ch {info.chapterIdx + 1}/{info.chapterCount} · pg {info.pageIdx + 1}/{info.pageCount} · ← → to page · drag device to rotate
          </span>
        )}
        {!error && !epub && !loading && (
          <span>Drop or upload an EPUB to preview it on the device.</span>
        )}
      </footer>
    </main>
  );
}
