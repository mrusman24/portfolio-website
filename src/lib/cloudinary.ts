/**
 * cloudinary.ts — Cloudinary image URL helper
 *
 * Builds optimised Cloudinary delivery URLs from a public ID.
 * Set PUBLIC_CLOUDINARY_CLOUD_NAME in .env to your cloud name.
 *
 * SECURITY: Only the cloud name (PUBLIC_ prefixed) is exposed.
 * Never add CLOUDINARY_API_SECRET or CLOUDINARY_API_KEY as PUBLIC_ variables.
 */

const CLOUD_NAME = import.meta.env.PUBLIC_CLOUDINARY_CLOUD_NAME as
  | string
  | undefined;

if (!CLOUD_NAME) {
  console.warn(
    '[cloudinary] PUBLIC_CLOUDINARY_CLOUD_NAME is not set. Cloudinary images will not resolve.',
  );
}

/**
 * Options for building a Cloudinary URL.
 */
export interface CloudinaryUrlOptions {
  /** Width in pixels — appends w_<n> transformation. */
  width?: number;
  /** Height in pixels — appends h_<n> transformation. */
  height?: number;
  /** Crop mode (default: "fill"). */
  crop?: string;
  /** Gravity (default: "auto"). */
  gravity?: string;
  /** Extra raw transformations to append (e.g. "r_max", "e_sharpen"). */
  rawTransformations?: string[];
  /**
   * Disable automatic format & quality optimisation.
   * By default f_auto,q_auto are always applied.
   */
  skipAutoOptimise?: boolean;
}

/**
 * Build a fully-qualified Cloudinary delivery URL.
 *
 * @param publicId  The public ID of the asset, e.g. "mypicture"
 * @param options   Optional transformations
 * @returns         Full Cloudinary URL string
 *
 * @example
 *   cloudinaryUrl('mypicture')
 *   // → "https://res.cloudinary.com/j0smn7b7/image/upload/f_auto,q_auto/mypicture"
 *
 *   cloudinaryUrl('mypicture', { width: 340, height: 340 })
 *   // → "https://res.cloudinary.com/j0smn7b7/image/upload/f_auto,q_auto,w_340,h_340,c_fill,g_auto/mypicture"
 */
export function cloudinaryUrl(
  publicId: string,
  options: CloudinaryUrlOptions = {},
): string {
  const cloud = CLOUD_NAME ?? '';

  const transforms: string[] = [];

  // Auto format & quality — always applied unless explicitly skipped
  if (!options.skipAutoOptimise) {
    transforms.push('f_auto', 'q_auto');
  }

  if (options.width) transforms.push(`w_${options.width}`);
  if (options.height) transforms.push(`h_${options.height}`);

  // When dimensions are specified, add crop & gravity defaults
  if (options.width || options.height) {
    transforms.push(`c_${options.crop ?? 'fill'}`);
    transforms.push(`g_${options.gravity ?? 'auto'}`);
  }

  if (options.rawTransformations) {
    transforms.push(...options.rawTransformations);
  }

  const transformStr = transforms.length > 0 ? transforms.join(',') : '';

  // Clean public ID — strip leading slash if present
  const cleanId = publicId.startsWith('/') ? publicId.slice(1) : publicId;

  return `https://res.cloudinary.com/${cloud}/image/upload${transformStr ? `/${transformStr}` : ''}/${cleanId}`;
}

/**
 * Build a srcset string for responsive Cloudinary images.
 *
 * @param publicId  The public ID of the asset
 * @param widths    Array of widths to generate srcset entries for
 * @param options   Base options (width/height will be overridden per entry)
 */
export function cloudinarySrcset(
  publicId: string,
  widths: number[],
  options: Omit<CloudinaryUrlOptions, 'width'> = {},
): string {
  return widths
    .map((w) => `${cloudinaryUrl(publicId, { ...options, width: w })} ${w}w`)
    .join(', ');
}
