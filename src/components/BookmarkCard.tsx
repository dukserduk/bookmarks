import { useState } from 'react';
import { Check, Copy, ExternalLink, Pencil, Pin, Trash2 } from 'lucide-react';
import { Bookmark, Category, ViewMode } from '../types/bookmarks';

interface BookmarkCardProps {
  bookmark: Bookmark;
  category?: Category;
  showCategoryName: boolean;
  viewMode: ViewMode;
  activeTags: string[];
  onToggleTag: (tag: string) => void;
  onSelectCategory?: (slug: string) => void;
  onTogglePin: (bookmark: Bookmark) => void;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (bookmark: Bookmark) => void;
}

function formatShortDate(date: Date | null): string {
  if (!date) return 'Just now';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function getDomainMonogram(domain: string): string {
  const clean = domain.replace(/^www\./, '');
  const parts = clean.split('.');
  const primary = parts[0] || 'BK';
  return primary.slice(0, 2).toUpperCase();
}

export function BookmarkCard({
  bookmark,
  category,
  showCategoryName,
  viewMode,
  activeTags,
  onToggleTag,
  onSelectCategory,
  onTogglePin,
  onEdit,
  onDelete,
}: BookmarkCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bookmark.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const monogram = getDomainMonogram(bookmark.domain);

  if (viewMode === 'grid') {
    return (
      <article className="group flex flex-col justify-between rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono-tabular text-xs font-medium flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                {monogram}
              </div>
              <div className="min-w-0">
                <a
                  href={bookmark.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 transition-colors line-clamp-2 leading-snug"
                >
                  {bookmark.title}
                </a>
                <p className="mt-0.5 text-xs font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                  {bookmark.domain}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onTogglePin(bookmark)}
              aria-label={bookmark.isPinned ? 'Unpin bookmark' : 'Pin bookmark'}
              className={`min-h-[36px] min-w-[36px] -mt-1 -mr-1.5 flex items-center justify-center rounded-lg transition-colors cursor-pointer shrink-0 ${
                bookmark.isPinned
                  ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Pin className="w-4 h-4" />
            </button>
          </div>

          {bookmark.note && (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
              {bookmark.note}
            </p>
          )}
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            {showCategoryName && category && (
              <>
                <button
                  type="button"
                  onClick={() => onSelectCategory?.(category.slug)}
                  className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  {category.name}
                </button>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-mono-tabular">{formatShortDate(bookmark.createdAt)}</span>
            {bookmark.tags.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {bookmark.tags.map((tag, idx) => {
                    const isActive = activeTags.includes(tag);
                    return (
                      <span key={tag} className="inline-flex items-center gap-2">
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                            /
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleTag(tag)}
                          className={`hover:underline cursor-pointer transition-colors ${
                            isActive
                              ? 'text-blue-700 dark:text-blue-400 font-semibold'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {tag}
                        </button>
                      </span>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-between">
            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline py-1"
            >
              <span>Open link</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label="Copy link"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onEdit(bookmark)}
                aria-label="Edit bookmark"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(bookmark)}
                aria-label="Delete bookmark"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-4 sm:px-5 py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors">
      <div className="flex items-start gap-3.5 min-w-0 flex-1">
        <div
          className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono-tabular text-xs font-medium flex items-center justify-center shrink-0 mt-0.5"
          aria-hidden="true"
        >
          {monogram}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 transition-colors truncate"
            >
              {bookmark.title}
            </a>
            {bookmark.isPinned && (
              <span className="text-xs font-medium text-blue-700 dark:text-blue-400 shrink-0">
                Pinned
              </span>
            )}
          </div>

          {bookmark.note && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {bookmark.note}
            </p>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tabular hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              {bookmark.domain}
            </a>
            {showCategoryName && category && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onSelectCategory?.(category.slug)}
                  className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  {category.name}
                </button>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{formatShortDate(bookmark.createdAt)}</span>

            {bookmark.tags.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {bookmark.tags.map((tag, idx) => {
                    const isActive = activeTags.includes(tag);
                    return (
                      <span key={tag} className="inline-flex items-center gap-2">
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                            /
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleTag(tag)}
                          className={`hover:underline cursor-pointer transition-colors ${
                            isActive
                              ? 'text-blue-700 dark:text-blue-400 font-semibold'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {tag}
                        </button>
                      </span>
                    );
                  })}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 sm:shrink-0 pl-12 sm:pl-0">
        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${bookmark.title}`}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
        </a>
        <button
          type="button"
          onClick={() => onTogglePin(bookmark)}
          aria-label={bookmark.isPinned ? 'Unpin bookmark' : 'Pin bookmark'}
          className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
            bookmark.isPinned
              ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50'
              : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Pin className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy link"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => onEdit(bookmark)}
          aria-label="Edit bookmark"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(bookmark)}
          aria-label="Delete bookmark"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}
