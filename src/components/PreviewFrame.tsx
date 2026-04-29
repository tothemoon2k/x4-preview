"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CONTENT_WIDTH,
  CROSSPOINT_CSS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
} from "@/lib/crosspoint-css";
import { ditherAllImages } from "@/lib/dither";
import { applyLanguage } from "@/lib/hyphenation";
import type { Chapter } from "@/lib/epub-loader";

type Props = {
  chapters: Chapter[];
  language: string;
  scale?: number;
};

export default function PreviewFrame({ chapters, language, scale = 1.5 }: Props) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const [pageCount, setPageCount] = useState(1);

  const chapter = chapters[chapterIdx];

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el || !chapter) return;
    el.innerHTML = chapter.html;
    applyLanguage(el, language);
    setPageIdx(0);
    void ditherAllImages(el).then(() => recalcPageCount(el, setPageCount));
    recalcPageCount(el, setPageCount);
  }, [chapter, language]);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    el.scrollLeft = pageIdx * CONTENT_WIDTH;
  }, [pageIdx, pageCount]);

  const goPrev = useCallback(() => {
    if (pageIdx > 0) setPageIdx((p) => p - 1);
    else if (chapterIdx > 0) {
      setChapterIdx((i) => i - 1);
      setPageIdx(Number.MAX_SAFE_INTEGER);
    }
  }, [pageIdx, chapterIdx]);

  const goNext = useCallback(() => {
    if (pageIdx < pageCount - 1) setPageIdx((p) => p + 1);
    else if (chapterIdx < chapters.length - 1) {
      setChapterIdx((i) => i + 1);
      setPageIdx(0);
    }
  }, [pageIdx, pageCount, chapterIdx, chapters.length]);

  useEffect(() => {
    if (pageIdx === Number.MAX_SAFE_INTEGER) {
      setPageIdx(Math.max(0, pageCount - 1));
    } else if (pageIdx >= pageCount) {
      setPageIdx(Math.max(0, pageCount - 1));
    }
  }, [pageIdx, pageCount]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev]);

  const totalPagesAcrossChapters = chapters.length;

  return (
    <div className="flex flex-col items-center gap-4">
      <style dangerouslySetInnerHTML={{ __html: CROSSPOINT_CSS }} />
      <div
        className="relative shadow-xl"
        style={{
          width: VIEWPORT_WIDTH * scale,
          height: VIEWPORT_HEIGHT * scale,
        }}
      >
        <div
          className="cp-frame"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <div ref={contentRef} className="cp-content" />
          <button
            type="button"
            aria-label="Previous page"
            onClick={goPrev}
            className="absolute inset-y-0 left-0 w-1/3 cursor-w-resize bg-transparent"
            style={{ all: "unset", position: "absolute", top: 0, bottom: 0, left: 0, width: "33%", cursor: "w-resize" }}
          />
          <button
            type="button"
            aria-label="Next page"
            onClick={goNext}
            className="absolute inset-y-0 right-0 w-1/3 cursor-e-resize bg-transparent"
            style={{ all: "unset", position: "absolute", top: 0, bottom: 0, right: 0, width: "33%", cursor: "e-resize" }}
          />
        </div>
      </div>

      <div className="flex items-center gap-6 font-mono text-sm text-zinc-700 dark:text-zinc-300">
        <button
          onClick={goPrev}
          disabled={chapterIdx === 0 && pageIdx === 0}
          className="rounded border px-3 py-1 disabled:opacity-30"
        >
          ← Prev
        </button>
        <span>
          ch {chapterIdx + 1}/{totalPagesAcrossChapters} · pg {pageIdx + 1}/{pageCount}
        </span>
        <button
          onClick={goNext}
          disabled={chapterIdx === chapters.length - 1 && pageIdx === pageCount - 1}
          className="rounded border px-3 py-1 disabled:opacity-30"
        >
          Next →
        </button>
      </div>
    </div>
  );
}

function recalcPageCount(el: HTMLDivElement, setPageCount: (n: number) => void) {
  const totalWidth = el.scrollWidth;
  const count = Math.max(1, Math.round(totalWidth / CONTENT_WIDTH));
  setPageCount(count);
}
