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
  onPageInfo?: (info: { chapterIdx: number; chapterCount: number; pageIdx: number; pageCount: number }) => void;
};

export default function PreviewFrame({ chapters, language, onPageInfo }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const landOnLastRef = useRef(false);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [scale, setScale] = useState(1);

  const chapter = chapters[chapterIdx];

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const s = Math.min(w / VIEWPORT_WIDTH, h / VIEWPORT_HEIGHT);
      setScale(s);
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el || !chapter) return;
    el.innerHTML = chapter.html;
    applyLanguage(el, language);
    const count = recalcPageCount(el, setPageCount);
    setPageIdx(landOnLastRef.current ? Math.max(0, count - 1) : 0);
    landOnLastRef.current = false;
    void ditherAllImages(el).then(() => recalcPageCount(el, setPageCount));
  }, [chapter, language]);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    el.scrollLeft = Math.min(pageIdx, pageCount - 1) * CONTENT_WIDTH;
  }, [pageIdx, pageCount]);

  const goPrev = useCallback(() => {
    if (pageIdx > 0) setPageIdx((p) => p - 1);
    else if (chapterIdx > 0) {
      landOnLastRef.current = true;
      setChapterIdx((i) => i - 1);
    }
  }, [pageIdx, chapterIdx]);

  const goNext = useCallback(() => {
    if (pageIdx < pageCount - 1) setPageIdx((p) => p + 1);
    else if (chapterIdx < chapters.length - 1) {
      landOnLastRef.current = false;
      setChapterIdx((i) => i + 1);
    }
  }, [pageIdx, pageCount, chapterIdx, chapters.length]);

  useEffect(() => {
    onPageInfo?.({ chapterIdx, chapterCount: chapters.length, pageIdx, pageCount });
  }, [chapterIdx, chapters.length, pageIdx, pageCount, onPageInfo]);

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

  return (
    <div ref={wrapRef} className="relative w-full h-full">
      <style dangerouslySetInnerHTML={{ __html: CROSSPOINT_CSS }} />
      <div
        className="cp-frame"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          position: "absolute",
          top: "50%",
          left: "50%",
          marginTop: -VIEWPORT_HEIGHT / 2,
          marginLeft: -VIEWPORT_WIDTH / 2,
        }}
      >
        <div ref={contentRef} className="cp-content" />
        <button
          type="button"
          aria-label="Previous page"
          onClick={goPrev}
          style={{ all: "unset", position: "absolute", top: 0, bottom: 0, left: 0, width: "33%", cursor: "w-resize" }}
        />
        <button
          type="button"
          aria-label="Next page"
          onClick={goNext}
          style={{ all: "unset", position: "absolute", top: 0, bottom: 0, right: 0, width: "33%", cursor: "e-resize" }}
        />
      </div>
    </div>
  );
}

function recalcPageCount(el: HTMLDivElement, setPageCount: (n: number) => void): number {
  const totalWidth = el.scrollWidth;
  const count = Math.max(1, Math.round(totalWidth / CONTENT_WIDTH));
  setPageCount(count);
  return count;
}
