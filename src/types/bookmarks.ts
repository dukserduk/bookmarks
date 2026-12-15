export type CategoryColor =
  | 'cobalt'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'slate'
  | 'teal'
  | 'orange';

export type CategoryIconName =
  | 'folder'
  | 'code'
  | 'palette'
  | 'book'
  | 'wrench'
  | 'globe'
  | 'briefcase'
  | 'compass'
  | 'music'
  | 'film'
  | 'shopping-bag'
  | 'heart';

export interface Category {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  color: CategoryColor;
  icon: CategoryIconName;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface Bookmark {
  id: string;
  ownerId: string;
  categoryId: string;
  title: string;
  url: string;
  domain: string;
  note: string;
  tags: string[];
  isPinned: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type SortOption = 'newest' | 'oldest' | 'title' | 'domain';
export type ViewMode = 'list' | 'grid';
export type TagMatchMode = 'any' | 'all';

export type RouteView =
  | { kind: 'all' }
  | { kind: 'pinned' }
  | { kind: 'category'; slug: string }
  | { kind: 'mobile-categories' }
  | { kind: 'mobile-account' };

export interface CategoryFormInput {
  name: string;
  description: string;
  color: CategoryColor;
  icon: CategoryIconName;
}

export interface BookmarkFormInput {
  categoryId: string;
  title: string;
  url: string;
  note: string;
  tags: string[];
  isPinned: boolean;
}

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  displayNameMaxLength: 80,
  categoryNameMinLength: 1,
  categoryNameMaxLength: 50,
  categorySlugMinLength: 1,
  categorySlugMaxLength: 64,
  categorySlugPattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  categoryDescriptionMaxLength: 200,
  bookmarkTitleMinLength: 1,
  bookmarkTitleMaxLength: 160,
  bookmarkUrlMinLength: 8,
  bookmarkUrlMaxLength: 2000,
  bookmarkUrlPattern: /^https?:\/\/.+/,
  bookmarkDomainMaxLength: 253,
  bookmarkNoteMaxLength: 500,
  bookmarkMaxTags: 10,
  bookmarkTagMinLength: 1,
  bookmarkTagMaxLength: 32,
} as const;

export const CATEGORY_COLORS: CategoryColor[] = [
  'cobalt',
  'emerald',
  'amber',
  'rose',
  'violet',
  'slate',
  'teal',
  'orange',
];

export const CATEGORY_ICONS: CategoryIconName[] = [
  'folder',
  'code',
  'palette',
  'book',
  'wrench',
  'globe',
  'briefcase',
  'compass',
  'music',
  'film',
  'shopping-bag',
  'heart',
];

export function slugifyCategory(name: string, existingSlugs: string[] = []): string {
  const base =
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 56) || 'category';

  if (!existingSlugs.includes(base)) {
    return base;
  }

  let counter = 2;
  let candidate = `${base}-${counter}`.slice(0, VALIDATION_LIMITS.categorySlugMaxLength);
  while (existingSlugs.includes(candidate)) {
    counter += 1;
    candidate = `${base}-${counter}`.slice(0, VALIDATION_LIMITS.categorySlugMaxLength);
  }
  return candidate;
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.slice(0, VALIDATION_LIMITS.bookmarkUrlMaxLength);
  }
  return `https://${trimmed}`.slice(0, VALIDATION_LIMITS.bookmarkUrlMaxLength);
}

export function extractDomain(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.replace(/^www\./i, '');
    return (host || 'link').slice(0, VALIDATION_LIMITS.bookmarkDomainMaxLength);
  } catch {
    return 'link';
  }
}

export function sanitizeTags(rawTags: string[]): string[] {
  const unique = new Set<string>();
  for (const tag of rawTags) {
    const cleaned = tag
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .slice(0, VALIDATION_LIMITS.bookmarkTagMaxLength);
    if (cleaned.length >= VALIDATION_LIMITS.bookmarkTagMinLength) {
      unique.add(cleaned);
    }
    if (unique.size >= VALIDATION_LIMITS.bookmarkMaxTags) break;
  }
  return Array.from(unique);
}

export function validateCategoryInput(
  input: CategoryFormInput,
  existingSlugs: string[] = []
): { valid: true; data: CategoryFormInput & { slug: string } } | { valid: false; error: string } {
  const name = input.name.trim().slice(0, VALIDATION_LIMITS.categoryNameMaxLength);
  if (name.length < VALIDATION_LIMITS.categoryNameMinLength) {
    return { valid: false, error: 'Category name is required.' };
  }

  const description = input.description.trim().slice(0, VALIDATION_LIMITS.categoryDescriptionMaxLength);
  const slug = slugifyCategory(name, existingSlugs);
  if (!VALIDATION_LIMITS.categorySlugPattern.test(slug)) {
    return { valid: false, error: 'Category name must contain letters or numbers.' };
  }

  const color: CategoryColor = CATEGORY_COLORS.includes(input.color) ? input.color : 'cobalt';
  const icon: CategoryIconName = CATEGORY_ICONS.includes(input.icon) ? input.icon : 'folder';

  return {
    valid: true,
    data: { name, slug, description, color, icon },
  };
}

export function validateBookmarkInput(
  input: BookmarkFormInput
):
  | { valid: true; data: BookmarkFormInput & { domain: string } }
  | { valid: false; error: string } {
  const url = normalizeUrl(input.url);
  if (
    url.length < VALIDATION_LIMITS.bookmarkUrlMinLength ||
    !VALIDATION_LIMITS.bookmarkUrlPattern.test(url)
  ) {
    return { valid: false, error: 'Please enter a valid http:// or https:// URL.' };
  }

  let domain: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'Only http:// and https:// links are supported.' };
    }
    domain = extractDomain(url);
  } catch {
    return { valid: false, error: 'Please enter a valid web address.' };
  }

  const title = (input.title.trim() || domain).slice(0, VALIDATION_LIMITS.bookmarkTitleMaxLength);
  if (title.length < VALIDATION_LIMITS.bookmarkTitleMinLength) {
    return { valid: false, error: 'Bookmark title is required.' };
  }

  if (!input.categoryId || !VALIDATION_LIMITS.idPattern.test(input.categoryId)) {
    return { valid: false, error: 'Please select a category.' };
  }

  const note = input.note.trim().slice(0, VALIDATION_LIMITS.bookmarkNoteMaxLength);
  const tags = sanitizeTags(input.tags);

  return {
    valid: true,
    data: {
      categoryId: input.categoryId,
      title,
      url,
      domain,
      note,
      tags,
      isPinned: Boolean(input.isPinned),
    },
  };
}
