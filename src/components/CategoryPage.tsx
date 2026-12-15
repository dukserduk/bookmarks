import React, { useMemo } from 'react';
import {
  Bookmark as BookmarkIcon,
  FolderPlus,
  LayoutGrid,
  List,
  MessageSquare,
  Pin,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  Bookmark,
  Category,
  SortOption,
  TagMatchMode,
  ViewMode,
} from '../types/bookmarks';
import { BookmarkCard } from './BookmarkCard';
import { CategoryIcon } from './CategoryIcon';

interface CategoryPageProps {
  mode: 'all' | 'pinned' | 'category';
  category: Category | null;
  categoriesById: Record<string, Category>;
  bookmarks: Bookmark[];
  totalCategoriesCount: number;
  isLoading: boolean;
  isSeeding: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  selectedTags: string[];
  tagMatchMode: TagMatchMode;
  onToggleTag: (tag: string) => void;
  onClearFilters: () => void;
  onChangeTagMatchMode: (mode: TagMatchMode) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onOpenAddBookmark: () => void;
  onOpenNewCategory: () => void;
  onOpenEditCategory: (category: Category) => void;
  onOpenChat: () => void;
  onSeedStarter: () => Promise<void>;
  onSelectCategorySlug: (slug: string) => void;
  onTogglePin: (bookmark: Bookmark) => void;
  onEditBookmark: (bookmark: Bookmark) => void;
  onDeleteBookmark: (bookmark: Bookmark) => void;
}

export function CategoryPage({
  mode,
  category,
  categoriesById,
  bookmarks,
  totalCategoriesCount,
  isLoading,
  isSeeding,
  searchQuery,
  onSearchChange,
  searchInputRef,
  selectedTags,
  tagMatchMode,
  onToggleTag,
  onClearFilters,
  onChangeTagMatchMode,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  onOpenAddBookmark,
  onOpenNewCategory,
  onOpenEditCategory,
  onOpenChat,
  onSeedStarter,
  onSelectCategorySlug,
  onTogglePin,
  onEditBookmark,
  onDeleteBookmark,
}: CategoryPageProps) {
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const bm of bookmarks) {
      for (const tag of bm.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    });
  }, [bookmarks]);

  const filteredBookmarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = bookmarks.filter((bm) => {
      if (selectedTags.length > 0) {
        if (tagMatchMode === 'all') {
          const hasAll = selectedTags.every((t) => bm.tags.includes(t));
          if (!hasAll) return false;
        } else {
          const hasAny = selectedTags.some((t) => bm.tags.includes(t));
          if (!hasAny) return false;
        }
      }

      if (q) {
        const hay = `${bm.title} ${bm.domain} ${bm.url} ${bm.note} ${bm.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'domain') return a.domain.localeCompare(b.domain);
      const ta = a.createdAt?.getTime() ?? 0;
      const tb = b.createdAt?.getTime() ?? 0;
      if (sortBy === 'oldest') return ta - tb;
      if (a.isPinned !== b.isPinned && mode !== 'pinned') {
        return a.isPinned ? -1 : 1;
      }
      return tb - ta;
    });
    return sorted;
  }, [bookmarks, searchQuery, selectedTags, tagMatchMode, sortBy, mode]);

  const pageTitle =
    mode === 'category' && category
      ? category.name
      : mode === 'pinned'
        ? 'Pinned Bookmarks'
        : 'All Bookmarks';

  const pageDescription =
    mode === 'category' && category
      ? category.description
      : mode === 'pinned'
        ? 'High-priority links pinned across all your category pages.'
        : 'Every saved link synchronized across your desktop and mobile devices.';

  const hasActiveFilters = Boolean(searchQuery.trim()) || selectedTags.length > 0;

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-start gap-3.5 min-w-0">
          {mode === 'category' && category ? (
            <CategoryIcon icon={category.icon} color={category.color} size="lg" />
          ) : mode === 'pinned' ? (
            <span className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 inline-flex items-center justify-center shrink-0">
              <Pin className="w-5 h-5" />
            </span>
          ) : (
            <span className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 inline-flex items-center justify-center shrink-0">
              <BookmarkIcon className="w-5 h-5" />
            </span>
          )}

          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              {pageTitle}
            </h1>
            {pageDescription && (
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
                {pageDescription}
              </p>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono-tabular">
                {bookmarks.length} {bookmarks.length === 1 ? 'bookmark' : 'bookmarks'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {tagCounts.length} {tagCounts.length === 1 ? 'tag' : 'tags'}
              </span>
              {mode === 'category' && category && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-slate-400 dark:text-slate-500">
                    #/category/{category.slug}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === 'category' && category && (
            <button
              type="button"
              onClick={() => onOpenEditCategory(category)}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Edit Page</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            <span>Ask Gemini</span>
          </button>
        </div>
      </div>

      {/* Search, Sort & View Controls */}
      <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={`Search in ${pageTitle.toLowerCase()}...`}
            aria-label={`Search bookmarks in ${pageTitle}`}
            className="w-full pl-10 pr-9 py-2 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <div className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 hidden sm:block" aria-hidden="true" />
            <label htmlFor="bookmark-sort-select" className="sr-only">
              Sort bookmarks
            </label>
            <select
              id="bookmark-sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title A–Z</option>
              <option value="domain">Domain A–Z</option>
            </select>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-800"
            role="group"
            aria-label="Layout view"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
              className={`px-2.5 py-1.5 min-h-[32px] rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`px-2.5 py-1.5 min-h-[32px] rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Tag Filter Bar */}
      {tagCounts.length > 0 && (
        <div className="mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Filter by tag
            </span>
            <div className="flex items-center gap-3">
              {selectedTags.length >= 2 && (
                <div
                  className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-xs"
                  role="group"
                  aria-label="Tag matching mode"
                >
                  <button
                    type="button"
                    onClick={() => onChangeTagMatchMode('any')}
                    className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      tagMatchMode === 'any'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Match any
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTagMatchMode('all')}
                    className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      tagMatchMode === 'all'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Match all
                  </button>
                </div>
              )}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
            {tagCounts.map(([tag, count]) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onToggleTag(tag)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span>{tag}</span>
                  <span
                    className={`font-mono-tabular text-[11px] ${
                      active ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="mt-6">
        {isLoading ? (
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="p-5 flex items-center gap-3.5 animate-pulse">
                <div className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : totalCategoriesCount === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 px-6 py-12 text-center">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Start your bookmark library
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Create your first dedicated category page, or load a starter set of four categories
              and sample bookmarks synced to your cloud account.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenNewCategory}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Create First Category</span>
              </button>
              <button
                type="button"
                onClick={() => void onSeedStarter()}
                disabled={isSeeding}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{isSeeding ? 'Loading starter library...' : 'Load Starter Categories'}</span>
              </button>
            </div>
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 px-6 py-12 text-center">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {mode === 'pinned'
                ? 'No pinned bookmarks yet'
                : `No bookmarks in ${pageTitle} yet`}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {mode === 'pinned'
                ? 'Pin important links from any category page to keep them within immediate reach.'
                : 'Save your first link here with tags so it syncs instantly across your devices.'}
            </p>
            {mode !== 'pinned' && (
              <button
                type="button"
                onClick={onOpenAddBookmark}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Bookmark</span>
              </button>
            )}
          </div>
        ) : filteredBookmarks.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 px-6 py-12 text-center">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              No bookmarks match these filters
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Try removing a tag filter or adjusting your search query.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredBookmarks.map((bm) => (
              <BookmarkCard
                key={bm.id}
                bookmark={bm}
                category={categoriesById[bm.categoryId]}
                showCategoryName={mode !== 'category'}
                viewMode="grid"
                activeTags={selectedTags}
                onToggleTag={onToggleTag}
                onSelectCategory={onSelectCategorySlug}
                onTogglePin={onTogglePin}
                onEdit={onEditBookmark}
                onDelete={onDeleteBookmark}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/90 overflow-hidden">
            {filteredBookmarks.map((bm) => (
              <BookmarkCard
                key={bm.id}
                bookmark={bm}
                category={categoriesById[bm.categoryId]}
                showCategoryName={mode !== 'category'}
                viewMode="list"
                activeTags={selectedTags}
                onToggleTag={onToggleTag}
                onSelectCategory={onSelectCategorySlug}
                onTogglePin={onTogglePin}
                onEdit={onEditBookmark}
                onDelete={onDeleteBookmark}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
