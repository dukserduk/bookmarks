import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Bookmark as BookmarkIcon,
  Download,
  FolderPlus,
  LogOut,
  MessageSquare,
  Moon,
  Pin,
  Plus,
  Sun,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  Bookmark,
  BookmarkFormInput,
  Category,
  CategoryFormInput,
  RouteView,
  SortOption,
  TagMatchMode,
  ViewMode,
} from './types/bookmarks';
import {
  createBookmark,
  createCategory,
  deleteBookmark,
  deleteCategoryWithBookmarks,
  ensureUserWorkspace,
  seedStarterWorkspace,
  subscribeBookmarks,
  subscribeCategories,
  toggleBookmarkPin,
  updateBookmark,
  updateCategory,
} from './services/bookmarkService';
import { AuthGate } from './components/AuthGate';
import { BookmarkModal } from './components/BookmarkModal';
import { CategoryIcon } from './components/CategoryIcon';
import { CategoryModal } from './components/CategoryModal';
import { CategoryPage } from './components/CategoryPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ChatPageContext, GeminiChatbot } from './components/GeminiChatbot';
import {
  MobileAccountPage,
  MobileBottomNav,
  MobileCategoriesPage,
  MobileTopBar,
} from './components/MobileViews';

function parseHashRoute(): RouteView {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '/' || raw === '/all') return { kind: 'all' };
  if (raw === '/pinned') return { kind: 'pinned' };
  if (raw === '/categories') return { kind: 'mobile-categories' };
  if (raw === '/account') return { kind: 'mobile-account' };
  const match = raw.match(/^\/category\/([a-z0-9-]+)$/);
  if (match) return { kind: 'category', slug: match[1] };
  return { kind: 'all' };
}

function routeToHash(route: RouteView): string {
  switch (route.kind) {
    case 'all':
      return '#/all';
    case 'pinned':
      return '#/pinned';
    case 'category':
      return `#/category/${route.slug}`;
    case 'mobile-categories':
      return '#/categories';
    case 'mobile-account':
      return '#/account';
  }
}

function FolioWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [bookmarksLoaded, setBookmarksLoaded] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const [route, setRoute] = useState<RouteView>(() => parseHashRoute());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const stored = window.localStorage.getItem('folio_view_mode');
    return stored === 'grid' ? 'grid' : 'list';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const stored = window.localStorage.getItem('folio_theme');
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    window.localStorage.setItem('folio_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    window.localStorage.setItem('folio_view_mode', viewMode);
  }, [viewMode]);

  const navigate = useCallback((next: RouteView) => {
    setRoute(next);
    setSelectedTags([]);
    setSearchQuery('');
    const nextHash = routeToHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      setSelectedTags([]);
      setSearchQuery('');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (!isTyping && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setCategoryModalOpen(false);
        setBookmarkModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCategories([]);
        setBookmarks([]);
        setCategoriesLoaded(false);
        setBookmarksLoaded(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  const userDisplayName = user?.displayName ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;

    let unsubCats: (() => void) | null = null;
    let unsubBookmarks: (() => void) | null = null;
    let cancelled = false;

    const boot = async () => {
      try {
        await ensureUserWorkspace(uid, userDisplayName);
        if (cancelled) return;

        unsubCats = subscribeCategories(
          uid,
          (items) => {
            setCategories(items);
            setCategoriesLoaded(true);
          },
          (err) => setFatalError(err)
        );

        unsubBookmarks = subscribeBookmarks(
          uid,
          (items) => {
            setBookmarks(items);
            setBookmarksLoaded(true);
          },
          (err) => setFatalError(err)
        );
      } catch (err) {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    void boot();

    return () => {
      cancelled = true;
      unsubCats?.();
      unsubBookmarks?.();
    };
  }, [authReady, uid, userDisplayName]);

  const categoriesById = useMemo(() => {
    const map: Record<string, Category> = {};
    for (const c of categories) {
      map[c.id] = c;
    }
    return map;
  }, [categories]);

  const countsByCategoryId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of bookmarks) {
      map[b.categoryId] = (map[b.categoryId] ?? 0) + 1;
    }
    return map;
  }, [bookmarks]);

  const activeCategory = useMemo(() => {
    if (route.kind !== 'category') return null;
    return categories.find((c) => c.slug === route.slug) ?? null;
  }, [route, categories]);

  // If user is on a deleted/unknown category slug after load, cleanly fall back to All Bookmarks
  useEffect(() => {
    if (categoriesLoaded && route.kind === 'category' && !activeCategory) {
      navigate({ kind: 'all' });
    }
  }, [categoriesLoaded, route, activeCategory, navigate]);

  const scopedBookmarks = useMemo(() => {
    if (route.kind === 'category' && activeCategory) {
      return bookmarks.filter((b) => b.categoryId === activeCategory.id);
    }
    if (route.kind === 'pinned') {
      return bookmarks.filter((b) => b.isPinned);
    }
    return bookmarks;
  }, [bookmarks, route, activeCategory]);

  const suggestedTags = useMemo(() => {
    const freq = new Map<string, number>();
    const source = activeCategory ? scopedBookmarks : bookmarks;
    for (const bm of source) {
      for (const t of bm.tags) {
        freq.set(t, (freq.get(t) ?? 0) + 1);
      }
    }
    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag);
  }, [activeCategory, scopedBookmarks, bookmarks]);

  const pinnedCount = useMemo(
    () => bookmarks.filter((b) => b.isPinned).length,
    [bookmarks]
  );

  const handleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Could not complete Google sign-in. Please allow popups and try again.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setChatOpen(false);
    await signOut(auth);
  };

  const handleSaveCategory = async (input: CategoryFormInput, editingId: string | null) => {
    if (!uid) return;
    if (editingId) {
      const otherSlugs = categories.filter((c) => c.id !== editingId).map((c) => c.slug);
      const nextSlug = await updateCategory(uid, editingId, input, otherSlugs);
      showToast('Category page updated');
      if (route.kind === 'category' && activeCategory?.id === editingId) {
        navigate({ kind: 'category', slug: nextSlug });
      }
    } else {
      const existingSlugs = categories.map((c) => c.slug);
      const created = await createCategory(uid, input, existingSlugs);
      showToast('Category page created');
      navigate({ kind: 'category', slug: created.slug });
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    if (!uid) return;
    const idsInCategory = bookmarks
      .filter((b) => b.categoryId === category.id)
      .map((b) => b.id);
    await deleteCategoryWithBookmarks(uid, category.id, idsInCategory);
    showToast(`Deleted "${category.name}"`);
    if (route.kind === 'category' && route.slug === category.slug) {
      navigate({ kind: 'all' });
    }
  };

  const handleSaveBookmark = async (input: BookmarkFormInput, editingId: string | null) => {
    if (!uid) return;
    if (editingId) {
      await updateBookmark(uid, editingId, input);
      showToast('Bookmark updated');
    } else {
      await createBookmark(uid, input);
      showToast('Bookmark saved to cloud');
    }
  };

  const handleTogglePin = async (bookmark: Bookmark) => {
    if (!uid) return;
    try {
      await toggleBookmarkPin(uid, bookmark.id, !bookmark.isPinned);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteBookmark = async (bookmark: Bookmark) => {
    if (!uid) return;
    try {
      await deleteBookmark(uid, bookmark.id);
      showToast('Bookmark deleted');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleSeedStarter = async () => {
    if (!uid || isSeeding) return;
    setIsSeeding(true);
    try {
      const firstSlug = await seedStarterWorkspace(
        uid,
        categories.map((c) => c.slug)
      );
      showToast('Starter categories and bookmarks added');
      if (firstSlug) {
        navigate({ kind: 'category', slug: firstSlug });
      }
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSeeding(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        color: c.color,
        icon: c.icon,
      })),
      bookmarks: bookmarks.map((b) => ({
        id: b.id,
        categoryId: b.categoryId,
        title: b.title,
        url: b.url,
        domain: b.domain,
        note: b.note,
        tags: b.tags,
        isPinned: b.isPinned,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `folio-bookmarks-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Library exported as JSON');
  };

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleOpenAddBookmark = () => {
    if (categories.length === 0) {
      setEditingCategory(null);
      setCategoryModalOpen(true);
      showToast('Create a category page first to save bookmarks');
      return;
    }
    setEditingBookmark(null);
    setBookmarkModalOpen(true);
  };

  const chatContext: ChatPageContext = useMemo(() => {
    if (!user) {
      return {
        pageKey: 'overview',
        pageTitle: 'Folio Overview',
        pageType: 'overview',
        activeTags: [],
        bookmarks: [],
        categoriesById: {},
      };
    }
    if (route.kind === 'category' && activeCategory) {
      return {
        pageKey: `category:${activeCategory.slug}`,
        pageTitle: activeCategory.name,
        pageType: 'category',
        categoryDescription: activeCategory.description,
        activeTags: selectedTags,
        bookmarks: scopedBookmarks,
        categoriesById,
      };
    }
    if (route.kind === 'pinned') {
      return {
        pageKey: 'pinned',
        pageTitle: 'Pinned Bookmarks',
        pageType: 'pinned',
        activeTags: selectedTags,
        bookmarks: scopedBookmarks,
        categoriesById,
      };
    }
    return {
      pageKey: 'all',
      pageTitle: 'All Bookmarks',
      pageType: 'all',
      activeTags: selectedTags,
      bookmarks,
      categoriesById,
    };
  }, [user, route, activeCategory, selectedTags, scopedBookmarks, bookmarks, categoriesById]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] dark:bg-[#0B0F17]">
        <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading Folio...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthGate
          onSignIn={handleSignIn}
          isSigningIn={isSigningIn}
          errorMessage={authError}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onOpenChat={() => setChatOpen(true)}
        />
        <GeminiChatbot
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          context={chatContext}
          layoutMode="overlay"
        />
      </>
    );
  }

  const isDataLoading = !categoriesLoaded || !bookmarksLoaded;
  const mobileTitle =
    route.kind === 'category' && activeCategory
      ? activeCategory.name
      : route.kind === 'pinned'
        ? 'Pinned'
        : route.kind === 'mobile-categories'
          ? 'Categories'
          : route.kind === 'mobile-account'
            ? 'Account'
            : 'All Bookmarks';

  const breadcrumbSection =
    route.kind === 'category' && activeCategory
      ? activeCategory.name
      : route.kind === 'pinned'
        ? 'Pinned'
        : 'All Bookmarks';

  const displayName = user.displayName || 'Workspace';
  const userEmail = user.email || '';

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[264px] shrink-0 h-screen sticky top-0 flex-col bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800">
        <div className="h-14 px-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 shrink-0">
          <button
            type="button"
            onClick={() => navigate({ kind: 'all' })}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap cursor-pointer"
          >
            Folio
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => navigate({ kind: 'all' })}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                route.kind === 'all' || route.kind === 'mobile-categories' || route.kind === 'mobile-account'
                  ? 'bg-blue-50/80 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 truncate">
                <BookmarkIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">All Bookmarks</span>
              </span>
              <span className="text-xs font-mono-tabular text-slate-400 dark:text-slate-500">
                {bookmarks.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate({ kind: 'pinned' })}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                route.kind === 'pinned'
                  ? 'bg-blue-50/80 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 truncate">
                <Pin className="w-4 h-4 shrink-0" />
                <span className="truncate">Pinned</span>
              </span>
              <span className="text-xs font-mono-tabular text-slate-400 dark:text-slate-500">
                {pinnedCount}
              </span>
            </button>
          </div>

          <div>
            <div className="px-3 mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Category Pages
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingCategory(null);
                  setCategoryModalOpen(true);
                }}
                aria-label="Create category page"
                className="w-7 h-7 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {categories.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400 dark:text-slate-500">
                No categories yet.
              </p>
            ) : (
              <nav aria-label="Bookmark categories" className="space-y-1">
                {categories.map((cat) => {
                  const isActive = route.kind === 'category' && route.slug === cat.slug;
                  const count = countsByCategoryId[cat.id] ?? 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => navigate({ kind: 'category', slug: cat.slug })}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 font-medium'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="text-xs font-mono-tabular text-slate-400 dark:text-slate-500 shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}

            <button
              type="button"
              onClick={() => {
                setEditingCategory(null);
                setCategoryModalOpen(true);
              }}
              className="mt-2 w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New Category Page</span>
            </button>
          </div>
        </div>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 text-xs font-bold flex items-center justify-center shrink-0">
                  {displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {userEmail}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={handleExportJson}
                title="Export JSON backup"
                aria-label="Export JSON backup"
                className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title="Sign out"
                aria-label="Sign out"
                className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Workspace Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-20 h-14 px-8 bg-[#F8F9FA]/90 dark:bg-[#0B0F17]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <button
              type="button"
              onClick={() => navigate({ kind: 'all' })}
              className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Library
            </button>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
              {breadcrumbSection}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setChatOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chatOpen
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{chatOpen ? 'Hide Gemini' : 'Gemini Chat'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddBookmark}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Bookmark</span>
            </button>
          </div>
        </header>

        {/* Mobile Top Bar */}
        <MobileTopBar
          title={mobileTitle}
          canAddBookmark={categories.length > 0 || route.kind !== 'mobile-account'}
          onOpenChat={() => setChatOpen(true)}
          onAddBookmark={handleOpenAddBookmark}
        />

        {/* Active Page Viewport */}
        <main className="flex-1 min-w-0">
          {route.kind === 'mobile-categories' ? (
            <div className="lg:hidden">
              <MobileCategoriesPage
                categories={categories}
                countsByCategoryId={countsByCategoryId}
                onOpenCategory={(slug) => navigate({ kind: 'category', slug })}
                onOpenNewCategory={() => {
                  setEditingCategory(null);
                  setCategoryModalOpen(true);
                }}
                onOpenChat={() => setChatOpen(true)}
                onSeedStarter={handleSeedStarter}
                isSeeding={isSeeding}
              />
            </div>
          ) : route.kind === 'mobile-account' ? (
            <div className="lg:hidden">
              <MobileAccountPage
                displayName={displayName}
                email={userEmail}
                photoURL={user.photoURL}
                totalCategories={categories.length}
                totalBookmarks={bookmarks.length}
                darkMode={darkMode}
                onToggleTheme={() => setDarkMode((d) => !d)}
                onExportJson={handleExportJson}
                onOpenChat={() => setChatOpen(true)}
                onSignOut={handleSignOut}
              />
            </div>
          ) : null}

          <div
            className={
              route.kind === 'mobile-categories' || route.kind === 'mobile-account'
                ? 'hidden lg:block'
                : 'block'
            }
          >
            <CategoryPage
              mode={
                route.kind === 'category' && activeCategory
                  ? 'category'
                  : route.kind === 'pinned'
                    ? 'pinned'
                    : 'all'
              }
              category={activeCategory}
              categoriesById={categoriesById}
              bookmarks={scopedBookmarks}
              totalCategoriesCount={categories.length}
              isLoading={isDataLoading}
              isSeeding={isSeeding}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchInputRef={searchInputRef}
              selectedTags={selectedTags}
              tagMatchMode={tagMatchMode}
              onToggleTag={handleToggleTag}
              onClearFilters={() => {
                setSelectedTags([]);
                setSearchQuery('');
              }}
              onChangeTagMatchMode={setTagMatchMode}
              sortBy={sortBy}
              onSortChange={setSortBy}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onOpenAddBookmark={handleOpenAddBookmark}
              onOpenNewCategory={() => {
                setEditingCategory(null);
                setCategoryModalOpen(true);
              }}
              onOpenEditCategory={(cat) => {
                setEditingCategory(cat);
                setCategoryModalOpen(true);
              }}
              onOpenChat={() => setChatOpen(true)}
              onSeedStarter={handleSeedStarter}
              onSelectCategorySlug={(slug) => navigate({ kind: 'category', slug })}
              onTogglePin={(bm) => void handleTogglePin(bm)}
              onEditBookmark={(bm) => {
                setEditingBookmark(bm);
                setBookmarkModalOpen(true);
              }}
              onDeleteBookmark={(bm) => void handleDeleteBookmark(bm)}
            />
          </div>
        </main>

        {/* Mobile Bottom Tab Bar */}
        <MobileBottomNav route={route} onNavigate={navigate} />
      </div>

      {/* Page-aware Gemini Chatbot (Desktop docked right panel / Mobile bottom sheet) */}
      <GeminiChatbot
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        context={chatContext}
        layoutMode="panel"
      />

      {/* Modals */}
      <CategoryModal
        isOpen={categoryModalOpen}
        editingCategory={editingCategory}
        bookmarkCountInCategory={
          editingCategory ? countsByCategoryId[editingCategory.id] ?? 0 : 0
        }
        existingSlugs={categories.map((c) => c.slug)}
        onClose={() => setCategoryModalOpen(false)}
        onSave={handleSaveCategory}
        onDelete={handleDeleteCategory}
      />

      <BookmarkModal
        isOpen={bookmarkModalOpen}
        editingBookmark={editingBookmark}
        categories={categories}
        defaultCategoryId={activeCategory?.id ?? categories[0]?.id ?? ''}
        suggestedTags={suggestedTags}
        onClose={() => setBookmarkModalOpen(false)}
        onSave={handleSaveBookmark}
      />

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FolioWorkspace />
    </ErrorBoundary>
  );
}
