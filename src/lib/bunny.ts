/**
 * bunny.ts — Bunny.net CDN helper
 *
 * All image URLs in the project flow through here.
 * Set PUBLIC_BUNNY_CDN_URL in .env to your Pull Zone base URL.
 * If the variable is missing or still set to the placeholder,
 * the helper falls back to the local /public path so development
 * works without a Bunny account.
 *
 * Architecture: Astro Site → Bunny CDN Pull Zone → Bunny Storage
 *
 * SECURITY: Only PUBLIC_ prefixed variables are exposed to the browser.
 * Never add Bunny Storage passwords or API keys as PUBLIC_ variables.
 */

const RAW_CDN = import.meta.env.PUBLIC_BUNNY_CDN_URL as string | undefined;

/**
 * Returns true when a real CDN URL has been configured.
 */
function isCdnConfigured(url: string | undefined): boolean {
  return (
    typeof url === 'string' &&
    url.length > 0 &&
    !url.includes('YOUR-BUNNY-CDN-HOSTNAME')
  );
}

/**
 * Resolved CDN base URL (no trailing slash).
 * Falls back to empty string so relative /public paths are used locally.
 */
export const BUNNY_CDN_BASE: string = isCdnConfigured(RAW_CDN)
  ? (RAW_CDN as string).replace(/\/$/, '')
  : '';

/**
 * Asset path categories used throughout the project.
 */
export const BUNNY_PATHS = {
  profile: 'profile',
  projects: 'projects',
  blog: 'blog',
} as const;

export type BunnyCategory = keyof typeof BUNNY_PATHS;

/**
 * Build a fully-qualified CDN URL for a Bunny-hosted asset.
 *
 * @param path   Path relative to the CDN root, e.g. "profile/muhammad-usman.webp"
 * @returns      Full URL when CDN is configured, otherwise a /public-relative path.
 *
 * @example
 *   bunnyUrl('profile/muhammad-usman.webp')
 *   // → "https://muhammadusmandev.b-cdn.net/profile/muhammad-usman.webp"
 *
 *   bunnyUrl('projects/crm-dashboard.webp')
 *   // → "https://muhammadusmandev.b-cdn.net/projects/crm-dashboard.webp"
 */
export function bunnyUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  if (BUNNY_CDN_BASE) {
    return `${BUNNY_CDN_BASE}/${cleanPath}`;
  }
  // Local fallback — serve from /public
  return `/${cleanPath}`;
}

/**
 * Convenience helper: build a URL under a specific category folder.
 *
 * @param category  "profile" | "projects" | "blog"
 * @param filename  Filename including extension, e.g. "muhammad-usman.webp"
 *
 * @example
 *   bunnyAsset('profile', 'muhammad-usman.webp')
 *   bunnyAsset('projects', 'crm-dashboard.webp')
 *   bunnyAsset('blog', 'astro-getting-started.webp')
 */
export function bunnyAsset(category: BunnyCategory, filename: string): string {
  return bunnyUrl(`${BUNNY_PATHS[category]}/${filename}`);
}

/**
 * Props accepted by the BunnyImage component.
 */
export interface BunnyImageProps {
  /** CDN-relative path, e.g. "profile/muhammad-usman.webp" */
  src: string;
  /** Descriptive alt text (required for accessibility). */
  alt: string;
  /** Rendered width in px — prevents CLS. */
  width: number;
  /** Rendered height in px — prevents CLS. */
  height: number;
  /**
   * "eager"  — preload; use for hero / above-the-fold images.
   * "lazy"   — defer (default); use for below-the-fold images.
   */
  loading?: 'eager' | 'lazy';
  /** Additional CSS class names applied to the <img>. */
  class?: string;
  /**
   * Responsive sizes attribute — tells the browser how wide the image
   * will be at each breakpoint so it can choose the right srcset entry.
   * Example: "(max-width: 768px) 100vw, 50vw"
   */
  sizes?: string;
  /**
   * Optional array of widths (px) to generate a srcset for responsive images.
   * Bunny Optimizer appends ?width=N when it is enabled on your Pull Zone.
   * Example: [320, 640, 960, 1200]
   */
  widths?: number[];
}
