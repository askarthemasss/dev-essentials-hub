/** A preview can display data and same-origin images without contacting a third-party origin.
 * Remote HTTP(S) images must be opted in; other schemes are not previewable.
 */
export function isAllowedPreviewImage(source: string, allowRemote: boolean, base = window.location.href): boolean {
  if (!source.trim()) return false;
  try {
    const url = new URL(source.trim(), base);
    const origin = new URL(base).origin;
    if (url.protocol === "data:") return /^data:image\/[a-z0-9.+-]+[;,]/i.test(source.trim());
    if (url.protocol === "blob:") return url.origin === origin;
    return (url.protocol === "http:" || url.protocol === "https:") &&
      (url.origin === origin || allowRemote);
  } catch {
    return false;
  }
}
