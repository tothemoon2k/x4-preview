@AGENTS.md

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, client-only Next.js app that previews EPUB files the way the **Xteink X4 e-reader running CrossPoint firmware** renders them. Drag in an EPUB, see how it will look on the device before transferring it. There is no backend — all parsing and rendering happens in the browser.

Strict mode is the default and only mode: the preview hides anything CrossPoint can't render (tables, SVG, MathML, embedded fonts, most CSS).

## Commands

```bash
npm run dev         # dev server on http://localhost:3000 (Turbopack)
npm run build       # production build
npm run lint        # eslint
npx tsc --noEmit    # type-check (no test suite)
```

There are no tests. Verification is hands-on: drag in an EPUB and compare to the device.

## Architecture

The render pipeline mirrors CrossPoint's own pipeline, but in the browser:

1. **`src/lib/epub-loader.ts`** — JSZip unzips the EPUB, a small DOMParser-based parser walks `META-INF/container.xml` → OPF → spine. Each chapter's XHTML is sanitized to the subset CrossPoint understands: `table`, `svg`, `math`, `style`, `script`, `link`, `meta` are dropped; unknown tags become `span`s; image `src`s are rewritten to blob URLs created from the EPUB's bundled images. Returns ordered `Chapter[]` plus a `Map<href, blobUrl>`.

2. **`src/lib/crosspoint-css.ts`** — A single CSS string and a set of pixel constants. **All rendering metrics are derived from the firmware source** (see "Rendering constants" below); do not change them without re-checking the firmware. The CSS strips the book's typography (`* { font-family: inherit !important; ... }`) and applies CrossPoint's defaults: Noto Serif 14pt, justified, 1.5em paragraph indent, paragraph spacing on, viewable + screen margins matching the device.

3. **`src/components/PreviewFrame.tsx`** — A 480×800 frame (CSS-scaled for the desktop viewport) that injects sanitized chapter HTML into a `cp-content` div using **CSS multi-column** for pagination (`column-width: CONTENT_WIDTH; column-gap: 0; column-fill: auto`). Paging is just `scrollLeft = pageIdx * CONTENT_WIDTH`. Page count = `round(scrollWidth / CONTENT_WIDTH)`. Arrow keys + tap zones drive navigation. Chapter boundaries reset the page index.

4. **`src/lib/dither.ts`** — Re-implements CrossPoint's 4-level Bayer dither (`lib/Epub/Epub/converters/DitherUtils.h`) byte-for-byte: same matrix, same `(bayer - 8) * 5` adjustment, same 64/128/192 thresholds. Runs on a canvas after each chapter loads, replaces `<img src>` with a dithered data URL. Loaded asynchronously after the layout pass so initial pagination is not blocked.

5. **`src/lib/hyphenation.ts`** — Just sets `lang` on the content root. Browsers' native `hyphens: auto` uses Liang-pattern engines (same algorithm family as CrossPoint's `hypher` library), so explicit hyphenation patterns are not bundled. If the in-browser breaks visibly diverge from the device, this is the file to revisit (Hyphenopoly.js was considered and intentionally skipped).

6. **`src/app/page.tsx`** — Drag-and-drop entry point. State is fully ephemeral: dropping a new file calls `disposeEpub` to revoke prior blob URLs, then `loadEpub` rebuilds.

## Rendering constants — where they come from

These numbers are not arbitrary. Each one is sourced from the firmware in `reference/crosspoint-reader/` (see "The reference repo" below). When tuning, re-derive from source rather than guessing.

| Constant | Value | Source |
|---|---|---|
| Font em-box | 29px (= 14pt × 150/72) | `lib/EpdFont/scripts/fontconvert.py` rasterizes at 150 DPI |
| Line height (advanceY) | 40px for Noto Serif 14 | `lib/EpdFont/builtinFonts/notoserif_14_regular.h` (5th positional field of `EpdFontData`) |
| Line compression (NORMAL) | 1.0× for Noto Serif | `src/CrossPointSettings.cpp` |
| Viewable margins | top 9, sides 3, bottom 3 | `lib/GfxRenderer/GfxRenderer.h` `VIEWABLE_MARGIN_*` |
| User screen margin (default) | 5px | `src/CrossPointSettings.h` |
| Bayer 4×4 matrix | exact | `lib/Epub/Epub/converters/DitherUtils.h` |
| Strict tag drops (table/SVG/math) | yes | `lib/Epub/Epub/parsers/ChapterHtmlSlimParser.cpp` skips these |
| CSS subset honored | margin/padding/text-align/font-weight/font-style/text-indent/display:none | `lib/Epub/Epub/css/CssParser.h` |

If you change `FONT_SIZE_PX` or `LINE_HEIGHT_PX` in `crosspoint-css.ts`, lines per page will diverge from the device. The math `~20 lines per 800px page` should hold.

## The reference repo

`reference/crosspoint-reader/` is a clone of the firmware (gitignored). It is the source of truth for rendering behavior. Its own `CLAUDE.md` is for firmware development on ESP32-C3 — **ignore those rules in this project**; they do not apply to the web app. Use the firmware repo only as a reference for what the device does.

If `reference/` is missing, re-clone with:
```bash
git clone --depth 1 https://github.com/crosspoint-reader/crosspoint-reader.git reference/crosspoint-reader
```

Test EPUBs go in `test-books/` (gitignored).

## Things to know before changing rendering

- **Don't add CSS support beyond CrossPoint's subset.** The whole point is to preview what the device shows. If a book's CSS makes it look fancier in the preview than on the device, the preview is wrong.
- **The pagination is column-based, not absolute-positioned.** This means a chapter's page count is whatever the browser decides given the column width. Don't try to page by line count.
- **Image dithering uses 0/85/170/255 gray levels.** That's the standard 4-level e-ink quantization. The firmware writes 2-bit pixel values (0–3) which the e-ink driver expands to those grayscale targets.
- **Glyph rendering will not be pixel-identical to the device.** The X4 uses 2-bit pre-rasterized bitmap fonts at 150 DPI; browsers use vector hinting + subpixel AA. Layout (line breaks, page breaks, image placement) should match closely; individual glyphs won't.
