import React, { useEffect, useState } from 'react';
import { Pin, Plus, X } from 'lucide-react';
import {
  Bookmark,
  BookmarkFormInput,
  Category,
  extractDomain,
  normalizeUrl,
  sanitizeTags,
  VALIDATION_LIMITS,
} from '../types/bookmarks';

interface BookmarkModalProps {
  isOpen: boolean;
  editingBookmark: Bookmark | null;
  categories: Category[];
  defaultCategoryId: string;
  suggestedTags: string[];
  onClose: () => void;
  onSave: (input: BookmarkFormInput, editingId: string | null) => Promise<void>;
}

export function BookmarkModal({
  isOpen,
  editingBookmark,
  categories,
  defaultCategoryId,
  suggestedTags,
  onClose,
  onSave,
}: BookmarkModalProps) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingBookmark) {
      setUrl(editingBookmark.url);
      setTitle(editingBookmark.title);
      setCategoryId(editingBookmark.categoryId);
      setNote(editingBookmark.note);
      setTags(editingBookmark.tags);
      setIsPinned(editingBookmark.isPinned);
    } else {
      setUrl('');
      setTitle('');
      setCategoryId(defaultCategoryId || categories[0]?.id || '');
      setNote('');
      setTags([]);
      setIsPinned(false);
    }
    setTagInput('');
    setError(null);
    setIsSaving(false);
  }, [isOpen, editingBookmark, defaultCategoryId, categories]);

  if (!isOpen) return null;

  const commitTagInput = (raw: string) => {
    const pieces = raw.split(/[,\s]+/).filter(Boolean);
    if (pieces.length === 0) return;
    setTags((prev) => sanitizeTags([...prev, ...pieces]));
    setTagInput('');
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitTagInput(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleUrlBlur = () => {
    if (!title.trim() && url.trim()) {
      const normalized = normalizeUrl(url);
      const domain = extractDomain(normalized);
      if (domain && domain !== 'link') {
        const cleanLabel = domain.split('.')[0];
        if (cleanLabel) {
          setTitle(cleanLabel.charAt(0).toUpperCase() + cleanLabel.slice(1));
        }
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const mergedTags = tagInput.trim()
      ? sanitizeTags([...tags, ...tagInput.split(/[,\s]+/)])
      : tags;

    setIsSaving(true);
    try {
      await onSave(
        {
          categoryId,
          title,
          url,
          note,
          tags: mergedTags,
          isPinned,
        },
        editingBookmark?.id ?? null
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save bookmark.');
    } finally {
      setIsSaving(false);
    }
  };

  const unusedSuggestions = suggestedTags.filter((t) => !tags.includes(t)).slice(0, 8);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookmark-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111827] border-t sm:border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2
            id="bookmark-modal-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingBookmark ? 'Edit Bookmark' : 'Add Bookmark'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label
              htmlFor="bm-url-input"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              URL
            </label>
            <input
              id="bm-url-input"
              type="text"
              inputMode="url"
              required
              autoFocus
              maxLength={VALIDATION_LIMITS.bookmarkUrlMaxLength}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onBlur={handleUrlBlur}
              placeholder="https://example.com/article"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="bm-title-input"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Title
              </label>
              <span className="text-xs font-mono-tabular text-slate-400">
                {title.length}/{VALIDATION_LIMITS.bookmarkTitleMaxLength}
              </span>
            </div>
            <input
              id="bm-title-input"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.bookmarkTitleMaxLength}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Descriptive title for this link"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="bm-category-select"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Category page
            </label>
            <select
              id="bm-category-select"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="bm-tags-input"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Tags
              </label>
              <span className="text-xs font-mono-tabular text-slate-400">
                {tags.length}/{VALIDATION_LIMITS.bookmarkMaxTags}
              </span>
            </div>

            <div className="flex gap-2">
              <input
                id="bm-tags-input"
                type="text"
                maxLength={VALIDATION_LIMITS.bookmarkTagMaxLength}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                disabled={tags.length >= VALIDATION_LIMITS.bookmarkMaxTags}
                placeholder="Type a tag and press Enter"
                className="flex-1 px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => commitTagInput(tagInput)}
                disabled={!tagInput.trim() || tags.length >= VALIDATION_LIMITS.bookmarkMaxTags}
                className="px-3.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>

            {tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs font-medium hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors cursor-pointer"
                    aria-label={`Remove tag ${tag}`}
                  >
                    <span>{tag}</span>
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}

            {unusedSuggestions.length > 0 && tags.length < VALIDATION_LIMITS.bookmarkMaxTags && (
              <div className="mt-2.5">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  Quick add existing tags:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {unusedSuggestions.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setTags((prev) => sanitizeTags([...prev, tag]))}
                      className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium transition-colors cursor-pointer"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="bm-note-input"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Note <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <span className="text-xs font-mono-tabular text-slate-400">
                {note.length}/{VALIDATION_LIMITS.bookmarkNoteMaxLength}
              </span>
            </div>
            <textarea
              id="bm-note-input"
              rows={3}
              maxLength={VALIDATION_LIMITS.bookmarkNoteMaxLength}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why you saved this link, key quotes, or next steps"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 resize-none"
            />
          </div>

          <div className="flex items-center justify-between py-1">
            <button
              type="button"
              role="switch"
              aria-checked={isPinned}
              onClick={() => setIsPinned((prev) => !prev)}
              className="inline-flex items-center gap-2.5 min-h-[44px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <span
                className={`w-9 h-5 rounded-full transition-colors inline-flex items-center px-0.5 ${
                  isPinned ? 'bg-blue-700 justify-end' : 'bg-slate-200 dark:bg-slate-700 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
              </span>
              <Pin className="w-4 h-4 text-slate-500" />
              <span>Pin to top of library</span>
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || categories.length === 0}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {isSaving
                ? 'Saving...'
                : editingBookmark
                  ? 'Save Changes'
                  : 'Save Bookmark'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
