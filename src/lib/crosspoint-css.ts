/**
 * CrossPoint default rendering metrics, derived from the firmware source:
 *   - fontconvert.py rasterizes at 150 DPI: ppem = pt * 150 / 72
 *   - Noto Serif size 14: em-box ~29px, advanceY 40px
 *     (lib/EpdFont/builtinFonts/notoserif_14_regular.h)
 *   - Line compression: NORMAL = 1.0x for Noto Serif (CrossPointSettings.cpp)
 *   - Screen viewable margins: top 9px, sides 3px, bottom 3px
 *     (lib/GfxRenderer/GfxRenderer.h, VIEWABLE_MARGIN_*)
 *   - User screen margin default: 5px (CrossPointSettings.h)
 *   - Justified text, paragraph spacing on (defaults)
 */
export const VIEWPORT_WIDTH = 480;
export const VIEWPORT_HEIGHT = 800;
export const VIEWABLE_MARGIN_TOP = 9;
export const VIEWABLE_MARGIN_LEFT = 3;
export const VIEWABLE_MARGIN_RIGHT = 3;
export const VIEWABLE_MARGIN_BOTTOM = 3;
export const USER_SCREEN_MARGIN = 5;

export const CONTENT_X = VIEWABLE_MARGIN_LEFT + USER_SCREEN_MARGIN;
export const CONTENT_Y = VIEWABLE_MARGIN_TOP + USER_SCREEN_MARGIN;
export const CONTENT_WIDTH = VIEWPORT_WIDTH - CONTENT_X - VIEWABLE_MARGIN_RIGHT - USER_SCREEN_MARGIN;
export const CONTENT_HEIGHT = VIEWPORT_HEIGHT - CONTENT_Y - VIEWABLE_MARGIN_BOTTOM - USER_SCREEN_MARGIN;

export const FONT_SIZE_PX = 29;
export const LINE_HEIGHT_PX = 40;
export const PARAGRAPH_SPACING_PX = LINE_HEIGHT_PX / 2;

export const CROSSPOINT_CSS = `
.cp-frame {
  width: ${VIEWPORT_WIDTH}px;
  height: ${VIEWPORT_HEIGHT}px;
  background: #ffffff;
  color: #000000;
  position: relative;
  overflow: hidden;
  font-family: 'Noto Serif', serif;
  font-size: ${FONT_SIZE_PX}px;
  line-height: ${LINE_HEIGHT_PX}px;
  font-weight: 400;
  font-style: normal;
}

.cp-content {
  position: absolute;
  top: ${CONTENT_Y}px;
  left: ${CONTENT_X}px;
  width: ${CONTENT_WIDTH}px;
  height: ${CONTENT_HEIGHT}px;
  column-width: ${CONTENT_WIDTH}px;
  column-gap: 0;
  column-fill: auto;
  text-align: justify;
  hyphens: auto;
  -webkit-hyphens: auto;
  word-wrap: break-word;
  overflow-wrap: break-word;
  overflow: hidden;
}

.cp-content * {
  font-family: inherit !important;
  color: inherit !important;
  background: transparent !important;
  text-decoration: none !important;
  letter-spacing: normal !important;
  word-spacing: normal !important;
  border: none !important;
  box-shadow: none !important;
  list-style-position: inside;
  max-width: 100%;
}

.cp-content p,
.cp-content div {
  margin: 0;
  padding: 0;
  text-indent: 1.5em;
  margin-bottom: ${PARAGRAPH_SPACING_PX}px;
  font-size: ${FONT_SIZE_PX}px;
  line-height: ${LINE_HEIGHT_PX}px;
}

.cp-content p:first-of-type,
.cp-content h1 + p,
.cp-content h2 + p,
.cp-content h3 + p,
.cp-content h4 + p {
  text-indent: 0;
}

.cp-content h1, .cp-content h2, .cp-content h3,
.cp-content h4, .cp-content h5, .cp-content h6 {
  font-weight: 700;
  text-align: center;
  text-indent: 0;
  margin: ${LINE_HEIGHT_PX}px 0 ${PARAGRAPH_SPACING_PX}px;
  font-size: ${FONT_SIZE_PX}px;
  line-height: ${LINE_HEIGHT_PX}px;
  break-after: avoid;
}

.cp-content em, .cp-content i, .cp-content cite {
  font-style: italic;
}

.cp-content strong, .cp-content b {
  font-weight: 700;
}

.cp-content blockquote {
  margin: ${PARAGRAPH_SPACING_PX}px 0;
  padding-left: 1em;
}

.cp-content ul, .cp-content ol {
  margin: 0 0 ${PARAGRAPH_SPACING_PX}px 1.5em;
  padding: 0;
}

.cp-content li {
  margin: 0;
  text-indent: 0;
}

.cp-content img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: ${PARAGRAPH_SPACING_PX}px auto;
  image-rendering: pixelated;
  filter: grayscale(1);
}

.cp-content figure {
  margin: ${PARAGRAPH_SPACING_PX}px 0;
  text-align: center;
}

.cp-content figcaption {
  font-size: ${FONT_SIZE_PX - 4}px;
  text-align: center;
  margin-top: 4px;
}

.cp-content pre, .cp-content code {
  font-family: 'Noto Serif', serif !important;
  white-space: pre-wrap;
}

.cp-content hr {
  border: none;
  border-top: 1px solid #000;
  margin: ${LINE_HEIGHT_PX}px auto;
  width: 60%;
}

.cp-content a {
  color: inherit;
  text-decoration: none;
}

.cp-content sub, .cp-content sup {
  font-size: 0.7em;
  line-height: 0;
}

.cp-content table,
.cp-content svg,
.cp-content math {
  display: none !important;
}
`;
