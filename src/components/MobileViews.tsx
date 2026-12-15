import {
  Bookmark as BookmarkIcon,
  ChevronRight,
  Download,
  FolderOpen,
  LogOut,
  MessageSquare,
  Moon,
  Pin,
  Plus,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { Category, RouteView } from '../types/bookmarks';
import { CategoryIcon } from './CategoryIcon';

interface MobileTopBarProps {
  title: string;
  canAddBookmark: boolean;
  onOpenChat: () => void;
  onAddBookmark: () => void;
}

export function MobileTopBar({
  title,
  canAddBookmark,
  onOpenChat,
  onAddBookmark,
}: MobileTopBarProps) {
  return (
    <header className="lg:hidden sticky top-0 z-30 h-[52px] px-3 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
      <div className="min-w-0 flex items-center gap-2 pl-1">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
          {title}
        </span>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={onOpenChat}
          aria-label="Open Gemini assistant"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
        >
          <MessageSquare className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={onAddBookmark}
          disabled={!canAddBookmark}
          aria-label="Add bookmark"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}

interface MobileBottomNavProps {
  route: RouteView;
  onNavigate: (next: RouteView) => void;
}

export function MobileBottomNav({ route, onNavigate }: MobileBottomNavProps) {
  const isCategoriesActive =
    route.kind === 'mobile-categories' || route.kind === 'category';
  const isAllActive = route.kind === 'all';
  const isPinnedActive = route.kind === 'pinned';
  const isAccountActive = route.kind === 'mobile-account';

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/92 dark:bg-[#111827]/92 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-4 items-center h-[56px]">
        <button
          type="button"
          onClick={() => onNavigate({ kind: 'mobile-categories' })}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
            isCategoriesActive
              ? 'text-blue-700 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <FolderOpen className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight mt-0.5">Categories</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: 'all' })}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
            isAllActive
              ? 'text-blue-700 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <BookmarkIcon className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight mt-0.5">All</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: 'pinned' })}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
            isPinnedActive
              ? 'text-blue-700 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Pin className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight mt-0.5">Pinned</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: 'mobile-account' })}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
            isAccountActive
              ? 'text-blue-700 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <UserIcon className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight mt-0.5">Account</span>
        </button>
      </div>
    </nav>
  );
}

interface MobileCategoriesPageProps {
  categories: Category[];
  countsByCategoryId: Record<string, number>;
  onOpenCategory: (slug: string) => void;
  onOpenNewCategory: () => void;
  onOpenChat: () => void;
  onSeedStarter: () => Promise<void>;
  isSeeding: boolean;
}

export function MobileCategoriesPage({
  categories,
  countsByCategoryId,
  onOpenCategory,
  onOpenNewCategory,
  onOpenChat,
  onSeedStarter,
  isSeeding,
}: MobileCategoriesPageProps) {
  return (
    <div className="px-4 py-6 pb-24 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            Categories
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
            {categories.length} dedicated {categories.length === 1 ? 'page' : 'pages'}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewCategory}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Category</span>
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No category pages yet
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Create your own categories or load a starter set to begin organizing bookmarks.
          </p>
          <button
            type="button"
            onClick={() => void onSeedStarter()}
            disabled={isSeeding}
            className="mt-4 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isSeeding ? 'Loading...' : 'Load Starter Categories'}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {categories.map((cat) => {
            const count = countsByCategoryId[cat.id] ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onOpenCategory(cat.slug)}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 active:bg-slate-100 dark:active:bg-slate-800 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <CategoryIcon icon={cat.icon} color={cat.color} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {cat.name}
                    </p>
                    {cat.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {cat.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    {count}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={onOpenChat}
        className="mt-4 w-full min-h-[48px] px-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2.5">
          <MessageSquare className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>Ask Gemini about your categories</span>
        </span>
        <ChevronRight className="w-4 h-4 text-slate-400" />
      </button>
    </div>
  );
}

interface MobileAccountPageProps {
  displayName: string;
  email: string;
  photoURL: string | null;
  totalCategories: number;
  totalBookmarks: number;
  darkMode: boolean;
  onToggleTheme: () => void;
  onExportJson: () => void;
  onOpenChat: () => void;
  onSignOut: () => Promise<void>;
}

export function MobileAccountPage({
  displayName,
  email,
  photoURL,
  totalCategories,
  totalBookmarks,
  darkMode,
  onToggleTheme,
  onExportJson,
  onOpenChat,
  onSignOut,
}: MobileAccountPageProps) {
  return (
    <div className="px-4 py-6 pb-24 max-w-2xl mx-auto space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 flex items-center gap-4">
        {photoURL ? (
          <img
            src={photoURL}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-display font-bold flex items-center justify-center">
            {displayName.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
            {displayName}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{email}</p>
          <p className="mt-1 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
            {totalCategories} categories · {totalBookmarks} bookmarks synced
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={onOpenChat}
          className="w-full min-h-[56px] px-4 flex items-center justify-between text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <MessageSquare className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Gemini Assistant</span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full min-h-[56px] px-4 flex items-center justify-between text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            {darkMode ? <Sun className="w-4 h-4 text-slate-500" /> : <Moon className="w-4 h-4 text-slate-500" />}
            <span>Appearance</span>
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {darkMode ? 'Dark' : 'Light'}
          </span>
        </button>

        <button
          type="button"
          onClick={onExportJson}
          className="w-full min-h-[56px] px-4 flex items-center justify-between text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export library (JSON)</span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="w-full min-h-[56px] px-4 flex items-center justify-between text-sm font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </span>
        </button>
      </div>
    </div>
  );
}
