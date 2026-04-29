/**
 * Hyphenation strategy: rely on the browser's native `hyphens: auto` (Chromium,
 * Firefox, Safari all use Liang-pattern engines under the hood — same algorithm
 * family CrossPoint uses via the `hypher` library). We just need to set the
 * `lang` attribute so the browser knows which pattern set to apply.
 */
export function applyLanguage(root: HTMLElement, lang: string): void {
  const normalized = normalizeLang(lang);
  root.setAttribute("lang", normalized);
}

function normalizeLang(lang: string): string {
  const trimmed = lang.trim().toLowerCase();
  if (!trimmed) return "en";
  return trimmed.split(/[-_]/)[0];
}
