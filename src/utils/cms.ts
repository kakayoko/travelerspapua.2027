import type { Language, PlatformSettings, TripCategory, User, UserRole } from '../types';

const ALLOWED_IMAGE_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);

export const MAX_CMS_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB raw upload (resized on client if raster)

export function validateBrandImageFile(file: {
  type: string;
  size: number;
}): { valid: true } | { valid: false; error: 'invalid_type' | 'too_large' } {
  if (!ALLOWED_IMAGE_MIME.has(file.type)) {
    return { valid: false, error: 'invalid_type' };
  }
  if (file.size > MAX_CMS_IMAGE_BYTES) {
    return { valid: false, error: 'too_large' };
  }
  return { valid: true };
}

/**
 * Splits a brand wordmark like "TravelersPapua" into two visual spans
 * ("Travelers" + "Papua") so custom names still get crisp dual-tone styling.
 */
export function splitBrandName(name: string): [string, string] {
  const cleaned = name.trim() || 'TravelersPapua';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return [parts.slice(0, -1).join(' ') + ' ', parts[parts.length - 1]];
  }
  // Split CamelCase word like "TravelersPapua" -> ["Travelers", "Papua"]
  const camelMatch = cleaned.match(/^([A-Z]?[a-z0-9]+)([A-Z][a-zA-Z0-9]*)$/);
  if (camelMatch) {
    return [camelMatch[1], camelMatch[2]];
  }
  return [cleaned, ''];
}

export function canAccessSuperAdminCMS(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canDeleteUser(actor: User, target: User, allUsers: User[]): {
  allowed: boolean;
  reason?: 'self' | 'last_super_admin';
} {
  if (actor.id === target.id) {
    return { allowed: false, reason: 'self' };
  }
  if (target.role === 'super_admin') {
    const superAdminCount = allUsers.filter((u) => u.role === 'super_admin').length;
    if (superAdminCount <= 1) {
      return { allowed: false, reason: 'last_super_admin' };
    }
  }
  return { allowed: true };
}

export function sanitizeSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}

export function mergeSettingsWithDefaults(
  defaults: PlatformSettings,
  override?: Partial<PlatformSettings>
): PlatformSettings {
  if (!override) return defaults;
  return {
    ...defaults,
    ...override,
    logoUrl: '/logo-travelerspapua.png',
    heroContent: override.heroContent
      ? {
          kicker: { ...defaults.heroContent!.kicker, ...override.heroContent.kicker },
          titleTop: { ...defaults.heroContent!.titleTop, ...override.heroContent.titleTop },
          titleHighlight: {
            ...defaults.heroContent!.titleHighlight,
            ...override.heroContent.titleHighlight,
          },
          subtitle: { ...defaults.heroContent!.subtitle, ...override.heroContent.subtitle },
          scriptAccent: {
            ...defaults.heroContent!.scriptAccent,
            ...override.heroContent.scriptAccent,
          },
        }
      : defaults.heroContent,
    ctaBanner: override.ctaBanner
      ? {
          script: { ...defaults.ctaBanner!.script, ...override.ctaBanner.script },
          sub: { ...defaults.ctaBanner!.sub, ...override.ctaBanner.sub },
        }
      : defaults.ctaBanner,
    aboutPage: override.aboutPage
      ? {
          ...defaults.aboutPage!,
          ...override.aboutPage,
          kicker: { ...defaults.aboutPage!.kicker, ...override.aboutPage.kicker },
          title: { ...defaults.aboutPage!.title, ...override.aboutPage.title },
          body: { ...defaults.aboutPage!.body, ...override.aboutPage.body },
          cards: Array.isArray(override.aboutPage.cards)
            ? override.aboutPage.cards
            : defaults.aboutPage!.cards,
        }
      : defaults.aboutPage,
    policiesContent: override.policiesContent
      ? {
          terms: { ...defaults.policiesContent!.terms, ...override.policiesContent.terms },
          privacy: { ...defaults.policiesContent!.privacy, ...override.policiesContent.privacy },
          cancellation: {
            ...defaults.policiesContent!.cancellation,
            ...override.policiesContent.cancellation,
          },
        }
      : defaults.policiesContent,
    bankAccounts: Array.isArray(override.bankAccounts)
      ? override.bankAccounts
      : defaults.bankAccounts,
  };
}

export function moveGalleryItem(gallery: string[], fromIndex: number, toIndex: number): string[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= gallery.length ||
    toIndex >= gallery.length ||
    fromIndex === toIndex
  ) {
    return gallery;
  }
  const next = [...gallery];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function removeGalleryItem(gallery: string[], index: number): string[] {
  if (index < 0 || index >= gallery.length) return gallery;
  return gallery.filter((_, idx) => idx !== index);
}

export function getCategoryLabel(
  categories: TripCategory[],
  slug: string,
  lang: Language,
  fallback?: string
): string {
  const found = categories.find((c) => c.slug === slug);
  if (found) return found.name[lang] || found.name.id || slug;
  if (fallback) return fallback;
  const defaults: Record<string, string> = {
    group_tours: 'Group Tours',
    underwater_tours: 'Underwater Tours',
    culture_tours: 'Culture Tours',
    trekking_tours: 'Trekking Tours',
    wildlife_nature_tours: 'Wildlife / Nature Tours',
  };
  if (defaults[slug]) return defaults[slug];
  return slug;
}

/**
 * Compresses raster images (PNG/JPG/WebP) to keep localStorage lightweight,
 * while passing SVG data URLs through unchanged.
 */
export function readAndOptimizeImageFile(
  file: File,
  maxDimension = 1280
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl || file.type === 'image/svg+xml') {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = file.type === 'image/png' && maxDimension <= 512 ? 'image/png' : 'image/webp';
        try {
          const compressed = canvas.toDataURL(outMime, outMime === 'image/webp' ? 0.84 : undefined);
          resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
