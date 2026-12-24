import { useEffect } from 'react';
import type { DocumentMetaConfig } from '../types/editorial';

const JSON_LD_SCRIPT_ID = 'tls-json-ld';
const SITE_NAME = 'Youth Broadcasting Corporation';
const DEFAULT_OG_IMAGE = '/og-cover.png';

function resolveAbsoluteUrl(pathOrUrl: string): string {
  if (typeof window === 'undefined') {
    return pathOrUrl;
  }
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${window.location.origin}${normalized}`;
}

function upsertMetaTag(
  selectorAttr: 'name' | 'property',
  attrValue: string,
  content: string,
): void {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${selectorAttr}="${attrValue}"]`,
  );
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(selectorAttr, attrValue);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function removeJsonLdScript(): void {
  const existing = document.getElementById(JSON_LD_SCRIPT_ID);
  if (existing) {
    existing.remove();
  }
}

function removeRobotsMeta(): void {
  const existing = document.head.querySelector<HTMLMetaElement>(
    'meta[name="robots"][data-tls-noindex="true"]',
  );
  if (existing) {
    existing.remove();
  }
}

export function useDocumentMeta(config: DocumentMetaConfig): void {
  const {
    title,
    description,
    ogType = 'website',
    ogImage = DEFAULT_OG_IMAGE,
    canonicalPath,
    jsonLd = null,
    noindex = false,
  } = config;

  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : null;

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    document.title = title;

    const resolvedOgImage = resolveAbsoluteUrl(ogImage);
    const targetPath =
      canonicalPath ??
      (typeof window !== 'undefined' ? window.location.pathname : '/');
    const resolvedCanonical = resolveAbsoluteUrl(targetPath);

    upsertMetaTag('name', 'description', description);
    upsertMetaTag('property', 'og:title', title);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:type', ogType);
    upsertMetaTag('property', 'og:site_name', SITE_NAME);
    upsertMetaTag('property', 'og:url', resolvedCanonical);
    upsertMetaTag('property', 'og:image', resolvedOgImage);
    upsertMetaTag('name', 'twitter:title', title);
    upsertMetaTag('name', 'twitter:description', description);
    upsertMetaTag('name', 'twitter:image', resolvedOgImage);

    upsertCanonicalLink(resolvedCanonical);

    if (noindex) {
      let robots = document.head.querySelector<HTMLMetaElement>(
        'meta[name="robots"][data-tls-noindex="true"]',
      );
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        robots.setAttribute('data-tls-noindex', 'true');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex, nofollow');
    } else {
      removeRobotsMeta();
    }

    if (serializedJsonLd) {
      let script = document.getElementById(
        JSON_LD_SCRIPT_ID,
      ) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = JSON_LD_SCRIPT_ID;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = serializedJsonLd;
    } else {
      removeJsonLdScript();
    }

    return () => {
      removeJsonLdScript();
      removeRobotsMeta();
    };
  }, [
    title,
    description,
    ogType,
    ogImage,
    canonicalPath,
    serializedJsonLd,
    noindex,
  ]);
}
