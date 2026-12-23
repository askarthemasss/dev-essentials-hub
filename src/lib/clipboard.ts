/**
 * Writes text to the clipboard and reports whether the write succeeded.
 * Clipboard access can fail (permissions, insecure context, an unfocused
 * document), so callers must be able to show a failure state instead of
 * claiming success. When the async Clipboard API is unavailable or rejects,
 * fall back to a temporary textarea and the legacy copy command.
 */
export async function copyText(text: string): Promise<boolean> {
  if (!text) return false;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path below.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}
