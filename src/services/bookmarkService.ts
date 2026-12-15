import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Bookmark,
  BookmarkFormInput,
  Category,
  CategoryColor,
  CategoryFormInput,
  CategoryIconName,
  extractDomain,
  slugifyCategory,
  validateBookmarkInput,
  validateCategoryInput,
  VALIDATION_LIMITS,
} from '../types/bookmarks';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function makeDocId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`;
}

export async function ensureUserWorkspace(uid: string, rawDisplayName: string | null): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const displayName = (rawDisplayName?.trim() || 'Bookmark Workspace').slice(
    0,
    VALIDATION_LIMITS.displayNameMaxLength
  );

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        ownerId: uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeCategories(
  uid: string,
  onData: (categories: Category[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/categories`;
  const q = query(
    collection(db, 'users', uid, 'categories'),
    where('ownerId', '==', uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Category[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? uid),
          name: String(data.name ?? 'Untitled'),
          slug: String(data.slug ?? d.id),
          description: String(data.description ?? ''),
          color: (data.color as CategoryColor) || 'cobalt',
          icon: (data.icon as CategoryIconName) || 'folder',
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt),
        };
      });
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeBookmarks(
  uid: string,
  onData: (bookmarks: Bookmark[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/bookmarks`;
  const q = query(
    collection(db, 'users', uid, 'bookmarks'),
    where('ownerId', '==', uid),
    limit(500)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Bookmark[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? uid),
          categoryId: String(data.categoryId ?? ''),
          title: String(data.title ?? 'Untitled'),
          url: String(data.url ?? ''),
          domain: String(data.domain ?? extractDomain(String(data.url ?? ''))),
          note: String(data.note ?? ''),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          isPinned: Boolean(data.isPinned),
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt),
        };
      });
      items.sort((a, b) => {
        const ta = a.createdAt?.getTime() ?? 0;
        const tb = b.createdAt?.getTime() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createCategory(
  uid: string,
  input: CategoryFormInput,
  existingSlugs: string[]
): Promise<{ id: string; slug: string }> {
  const validated = validateCategoryInput(input, existingSlugs);
  if (!validated.valid) {
    throw new Error(validated.error);
  }

  const categoryId = makeDocId('cat');
  const path = `users/${uid}/categories/${categoryId}`;

  try {
    await setDoc(doc(db, 'users', uid, 'categories', categoryId), {
      ownerId: uid,
      name: validated.data.name,
      slug: validated.data.slug,
      description: validated.data.description,
      color: validated.data.color,
      icon: validated.data.icon,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: categoryId, slug: validated.data.slug };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(
  uid: string,
  categoryId: string,
  input: CategoryFormInput,
  existingOtherSlugs: string[]
): Promise<string> {
  const validated = validateCategoryInput(input, existingOtherSlugs);
  if (!validated.valid) {
    throw new Error(validated.error);
  }

  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'categories', categoryId), {
      name: validated.data.name,
      slug: validated.data.slug,
      description: validated.data.description,
      color: validated.data.color,
      icon: validated.data.icon,
      updatedAt: serverTimestamp(),
    });
    return validated.data.slug;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategoryWithBookmarks(
  uid: string,
  categoryId: string,
  bookmarkIdsInCategory: string[]
): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    const batch = writeBatch(db);
    for (const bmId of bookmarkIdsInCategory.slice(0, 450)) {
      batch.delete(doc(db, 'users', uid, 'bookmarks', bmId));
    }
    batch.delete(doc(db, 'users', uid, 'categories', categoryId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createBookmark(uid: string, input: BookmarkFormInput): Promise<string> {
  const validated = validateBookmarkInput(input);
  if (!validated.valid) {
    throw new Error(validated.error);
  }

  const bookmarkId = makeDocId('bm');
  const path = `users/${uid}/bookmarks/${bookmarkId}`;

  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', bookmarkId), {
      ownerId: uid,
      categoryId: validated.data.categoryId,
      title: validated.data.title,
      url: validated.data.url,
      domain: validated.data.domain,
      note: validated.data.note,
      tags: validated.data.tags,
      isPinned: validated.data.isPinned,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return bookmarkId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookmark(
  uid: string,
  bookmarkId: string,
  input: BookmarkFormInput
): Promise<void> {
  const validated = validateBookmarkInput(input);
  if (!validated.valid) {
    throw new Error(validated.error);
  }

  const path = `users/${uid}/bookmarks/${bookmarkId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'bookmarks', bookmarkId), {
      categoryId: validated.data.categoryId,
      title: validated.data.title,
      url: validated.data.url,
      domain: validated.data.domain,
      note: validated.data.note,
      tags: validated.data.tags,
      isPinned: validated.data.isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleBookmarkPin(
  uid: string,
  bookmarkId: string,
  isPinned: boolean
): Promise<void> {
  const path = `users/${uid}/bookmarks/${bookmarkId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'bookmarks', bookmarkId), {
      isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookmark(uid: string, bookmarkId: string): Promise<void> {
  const path = `users/${uid}/bookmarks/${bookmarkId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', bookmarkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterWorkspace(
  uid: string,
  existingSlugs: string[]
): Promise<string> {
  const path = `users/${uid}/categories`;
  const starterCategories: {
    key: string;
    name: string;
    description: string;
    color: CategoryColor;
    icon: CategoryIconName;
  }[] = [
    {
      key: 'design',
      name: 'Design & UI',
      description: 'Typography, interface patterns, color references, and design systems.',
      color: 'cobalt',
      icon: 'palette',
    },
    {
      key: 'engineering',
      name: 'Engineering',
      description: 'Documentation, architecture deep-dives, and web platform references.',
      color: 'emerald',
      icon: 'code',
    },
    {
      key: 'reading',
      name: 'Reading List',
      description: 'Long-form essays, newsletters, and evergreen articles to revisit.',
      color: 'amber',
      icon: 'book',
    },
    {
      key: 'tools',
      name: 'Tools & Utilities',
      description: 'Everyday productivity web apps, converters, and workflow shortcuts.',
      color: 'violet',
      icon: 'wrench',
    },
  ];

  const batch = writeBatch(db);
  const slugsSoFar = [...existingSlugs];
  const categoryIds: Record<string, string> = {};
  let firstSlug = '';

  for (const cat of starterCategories) {
    const id = makeDocId(`cat_${cat.key}`);
    const slug = slugifyCategory(cat.name, slugsSoFar);
    slugsSoFar.push(slug);
    categoryIds[cat.key] = id;
    if (!firstSlug) firstSlug = slug;

    batch.set(doc(db, 'users', uid, 'categories', id), {
      ownerId: uid,
      name: cat.name,
      slug,
      description: cat.description,
      color: cat.color,
      icon: cat.icon,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const starterBookmarks: {
    catKey: string;
    title: string;
    url: string;
    note: string;
    tags: string[];
    isPinned: boolean;
  }[] = [
    {
      catKey: 'design',
      title: 'Practical Typography by Matthew Butterick',
      url: 'https://practicaltypography.com/',
      note: 'Essential reference for web hierarchy, line spacing, and clean measure.',
      tags: ['typography', 'reference', 'editorial'],
      isPinned: true,
    },
    {
      catKey: 'design',
      title: 'Radix Colors — Accessible Palette System',
      url: 'https://www.radix-ui.com/colors',
      note: '12-step contrast scales engineered for light and dark UI surfaces.',
      tags: ['color', 'accessibility', 'ui'],
      isPinned: false,
    },
    {
      catKey: 'engineering',
      title: 'MDN Web Docs — CSS Grid Layout Guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout',
      note: 'Complete specification and practical examples for responsive grids.',
      tags: ['css', 'frontend', 'docs'],
      isPinned: true,
    },
    {
      catKey: 'engineering',
      title: 'TypeScript Handbook',
      url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
      note: 'Type narrowing, utility types, and generics reference.',
      tags: ['typescript', 'docs'],
      isPinned: false,
    },
    {
      catKey: 'reading',
      title: 'Stripe Press — Ideas for Progress',
      url: 'https://press.stripe.com/',
      note: 'Curated books and essays on science, infrastructure, and craftsmanship.',
      tags: ['books', 'essays'],
      isPinned: false,
    },
    {
      catKey: 'tools',
      title: 'Excalidraw — Virtual Whiteboard',
      url: 'https://excalidraw.com/',
      note: 'Fast hand-drawn architecture diagrams and wireframes in the browser.',
      tags: ['diagrams', 'whiteboard', 'productivity'],
      isPinned: true,
    },
  ];

  for (const bm of starterBookmarks) {
    const id = makeDocId('bm');
    batch.set(doc(db, 'users', uid, 'bookmarks', id), {
      ownerId: uid,
      categoryId: categoryIds[bm.catKey],
      title: bm.title,
      url: bm.url,
      domain: extractDomain(bm.url),
      note: bm.note,
      tags: bm.tags,
      isPinned: bm.isPinned,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return firstSlug;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
