export function buildArticleShareUrl(
  pathOrSlug: string,
  origin?: string,
): string {
  const trimmed = pathOrSlug.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const resolvedOrigin =
    origin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://thelensa-smada.demo');

  const cleanOrigin = resolvedOrigin.replace(/\/+$/, '');

  if (!trimmed) {
    return `${cleanOrigin}/artikel`;
  }

  const normalizedPath = trimmed.startsWith('/')
    ? trimmed
    : `/artikel/${trimmed}`;

  return `${cleanOrigin}${normalizedPath}`;
}

export function buildWhatsAppShareUrl(title: string, url: string): string {
  const text = title.trim() ? `${title.trim()} — ${url}` : url;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildFacebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea fallback
  }

  try {
    if (typeof document === 'undefined' || !document.body) {
      return false;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
