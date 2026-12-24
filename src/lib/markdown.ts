import { marked } from "marked";
import DOMPurify from "dompurify";
import TurndownService from "turndown";
import { isAllowedPreviewImage } from "./preview-images";

marked.setOptions({
  gfm: true,
  breaks: true,
});

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A") {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }
  if (node.tagName === "IMG") node.setAttribute("referrerpolicy", "no-referrer");
});

const turndown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
});
turndown.remove(["script", "style", "noscript"]);

export function markdownToHtml(markdown: string): string {
  return marked.parse(markdown, { async: false }) as string;
}

export function markdownToSafeHtml(markdown: string, allowRemoteImages = false): string {
  // The hook runs while markup is inert, before insertion into the preview.
  // Scope the synchronous hook to this call so one preview's consent cannot
  // affect other sanitization.
  DOMPurify.addHook("uponSanitizeAttribute", (node, data) => {
    if (data.attrName === "src") {
      data.keepAttr = node.nodeName === "IMG" && isAllowedPreviewImage(data.attrValue, allowRemoteImages);
    }
  });
  try {
    return DOMPurify.sanitize(markdownToHtml(markdown), {
      USE_PROFILES: { html: true },
      FORBID_TAGS: ["style", "link", "base", "meta", "iframe", "object", "embed", "video", "audio", "source", "track", "form", "picture"],
      // Prevent secondary image URLs or CSS from bypassing the src policy.
      FORBID_ATTR: ["srcset", "style", "poster", "background", "ping", "action", "formaction", "autofocus"],
    });
  } finally {
    DOMPurify.removeHook("uponSanitizeAttribute");
  }
}

/**
 * Converts an HTML string to Markdown. The HTML is parsed into an inert
 * document (no scripts run, no resources load) before Turndown reads it.
 */
export function htmlToMarkdown(html: string): string {
  const document = new DOMParser().parseFromString(html, "text/html");
  return turndown.turndown(document.body).trim();
}
