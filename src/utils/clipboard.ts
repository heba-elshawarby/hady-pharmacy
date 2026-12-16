/**
 * Clipboard helper with robust fallback for browsers and iframes.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text || typeof text !== 'string') return false;

  const trimmed = text.trim();
  if (!trimmed) return false;

  // Modern Async Clipboard API
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(trimmed);
      return true;
    } catch {
      // Fall through to fallback
    }
  }

  // Fallback for iframe environments or unsupported browsers
  try {
    const textArea = document.createElement('textarea');
    textArea.value = trimmed;
    // Prevent scrolling to bottom of page in MS Edge
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    textArea.setAttribute('readonly', '');
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    console.warn('Fallback copy failed:', err);
    return false;
  }
}

/**
 * Generates a direct Google Images search URL for the given medicine name.
 */
export function getGoogleImagesUrl(query: string): string {
  const clean = (query || '').trim();
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(clean)}`;
}
