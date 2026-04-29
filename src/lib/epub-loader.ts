import JSZip from "jszip";

export type LoadedEpub = {
  title: string;
  language: string;
  chapters: Chapter[];
  imageUrls: Map<string, string>;
};

export type Chapter = {
  id: string;
  href: string;
  html: string;
};

const XML_NS = "http://www.w3.org/2001/XMLSchema-instance";

export async function loadEpub(file: File | ArrayBuffer): Promise<LoadedEpub> {
  const buf = file instanceof File ? await file.arrayBuffer() : file;
  const zip = await JSZip.loadAsync(buf);

  const containerXml = await readText(zip, "META-INF/container.xml");
  const opfPath = parseContainer(containerXml);
  const opfDir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";

  const opfXml = await readText(zip, opfPath);
  const { spine, manifest, metadata } = parseOpf(opfXml);

  const imageUrls = new Map<string, string>();
  for (const item of manifest.values()) {
    if (item.mediaType.startsWith("image/")) {
      const fullPath = resolvePath(opfDir, item.href);
      const blob = await zip.file(fullPath)?.async("blob");
      if (blob) {
        const typedBlob = blob.slice(0, blob.size, item.mediaType);
        imageUrls.set(fullPath, URL.createObjectURL(typedBlob));
        imageUrls.set(item.href, URL.createObjectURL(typedBlob));
      }
    }
  }

  const chapters: Chapter[] = [];
  for (const id of spine) {
    const item = manifest.get(id);
    if (!item) continue;
    const fullPath = resolvePath(opfDir, item.href);
    const raw = await readText(zip, fullPath);
    const html = sanitizeChapter(raw, fullPath, imageUrls);
    chapters.push({ id, href: item.href, html });
  }

  return {
    title: metadata.title,
    language: metadata.language,
    chapters,
    imageUrls,
  };
}

export function disposeEpub(epub: LoadedEpub) {
  for (const url of epub.imageUrls.values()) {
    URL.revokeObjectURL(url);
  }
}

async function readText(zip: JSZip, path: string): Promise<string> {
  const file = zip.file(path) ?? zip.file(decodeURIComponent(path));
  if (!file) throw new Error(`EPUB missing file: ${path}`);
  return file.async("string");
}

function parseContainer(xml: string): string {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const rootfile = doc.querySelector("rootfile[full-path]");
  if (!rootfile) throw new Error("EPUB container.xml has no rootfile");
  return rootfile.getAttribute("full-path")!;
}

type ManifestItem = { id: string; href: string; mediaType: string };

function parseOpf(xml: string): {
  spine: string[];
  manifest: Map<string, ManifestItem>;
  metadata: { title: string; language: string };
} {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const manifest = new Map<string, ManifestItem>();
  for (const item of Array.from(doc.querySelectorAll("manifest > item"))) {
    const id = item.getAttribute("id");
    const href = item.getAttribute("href");
    const mediaType = item.getAttribute("media-type") ?? "";
    if (id && href) manifest.set(id, { id, href, mediaType });
  }

  const spine: string[] = [];
  for (const ref of Array.from(doc.querySelectorAll("spine > itemref"))) {
    const idref = ref.getAttribute("idref");
    if (idref && manifest.has(idref)) spine.push(idref);
  }

  const title = doc.querySelector("metadata > title, metadata > *|title")?.textContent?.trim() ?? "Untitled";
  const language = doc.querySelector("metadata > language, metadata > *|language")?.textContent?.trim() ?? "en";

  return { spine, manifest, metadata: { title, language } };
}

function resolvePath(base: string, href: string): string {
  if (href.startsWith("/")) return href.slice(1);
  const stack = base.split("/").filter(Boolean);
  for (const seg of href.split("/")) {
    if (seg === "..") stack.pop();
    else if (seg !== ".") stack.push(seg);
  }
  return stack.join("/");
}

const ALLOWED_TAGS = new Set([
  "html", "head", "body", "title",
  "p", "div", "span", "br", "hr",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "em", "i", "strong", "b", "u", "s", "small", "sub", "sup",
  "a", "blockquote", "q", "cite",
  "ul", "ol", "li", "dl", "dt", "dd",
  "img", "figure", "figcaption",
  "section", "article", "header", "footer", "nav", "aside",
  "abbr", "code", "pre",
]);

const ALLOWED_ATTRS = new Set(["href", "src", "alt", "title", "class", "id", "lang", "xml:lang"]);

function sanitizeChapter(rawHtml: string, chapterPath: string, imageUrls: Map<string, string>): string {
  let html = rawHtml.replace(/<\?xml[^?]*\?>/g, "").replace(/<!DOCTYPE[^>]*>/gi, "");

  const doc = new DOMParser().parseFromString(html, "text/html");

  const chapterDir = chapterPath.includes("/") ? chapterPath.slice(0, chapterPath.lastIndexOf("/") + 1) : "";

  const walk = (node: Element) => {
    const children = Array.from(node.children);
    for (const child of children) {
      const tag = child.tagName.toLowerCase();

      if (tag === "table" || tag === "svg" || tag === "math") {
        child.remove();
        continue;
      }

      if (tag === "style" || tag === "script" || tag === "link" || tag === "meta") {
        child.remove();
        continue;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        const span = doc.createElement("span");
        while (child.firstChild) span.appendChild(child.firstChild);
        child.replaceWith(span);
        walk(span);
        continue;
      }

      for (const attr of Array.from(child.attributes)) {
        const name = attr.name.toLowerCase();
        if (!ALLOWED_ATTRS.has(name) && !name.startsWith("data-")) {
          child.removeAttribute(attr.name);
        }
      }

      if (tag === "img") {
        const src = child.getAttribute("src");
        if (src) {
          const resolved = resolvePath(chapterDir, src);
          const url = imageUrls.get(resolved) ?? imageUrls.get(src);
          if (url) child.setAttribute("src", url);
          else child.remove();
        } else {
          child.remove();
        }
        continue;
      }

      if (tag === "a") {
        child.removeAttribute("href");
      }

      walk(child);
    }
  };

  const body = doc.body;
  if (body) walk(body);

  return body?.innerHTML ?? "";
}
