import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  Category,
  CategoryColor,
  CategoryFormInput,
  CategoryIconName,
  slugifyCategory,
  VALIDATION_LIMITS,
} from '../types/bookmarks';
import { CATEGORY_COLOR_STYLES, CATEGORY_ICON_LABELS, CategoryIcon } from './CategoryIcon';

interface CategoryModalProps {
  isOpen: boolean;
  editingCategory: Category | null;
  bookmarkCountInCategory: number;
  existingSlugs: string[];
  onClose: () => void;
  onSave: (input: CategoryFormInput, editingId: string | null) => Promise<void>;
  onDelete?: (category: Category) => Promise<void>;
}

export function CategoryModal({
  isOpen,
  editingCategory,
  bookmarkCountInCategory,
  existingSlugs,
  onClose,
  onSave,
  onDelete,
}: CategoryModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<CategoryColor>('cobalt');
  const [icon, setIcon] = useState<CategoryIconName>('folder');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingCategory) {
      setName(editingCategory.name);
      setDescription(editingCategory.description);
      setColor(editingCategory.color);
      setIcon(editingCategory.icon);
    } else {
      setName('');
      setDescription('');
      setColor('cobalt');
      setIcon('folder');
    }
    setError(null);
    setConfirmDelete(false);
    setIsSaving(false);
  }, [isOpen, editingCategory]);

  if (!isOpen) return null;

  const otherSlugs = editingCategory
    ? existingSlugs.filter((s) => s !== editingCategory.slug)
    : existingSlugs;
  const previewSlug = name.trim() ? slugifyCategory(name, otherSlugs) : 'category-name';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await onSave({ name, description, color, icon }, editingCategory?.id ?? null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingCategory || !onDelete) return;
    setIsSaving(true);
    setError(null);
    try {
      await onDelete(editingCategory);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111827] border-t sm:border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <CategoryIcon icon={icon} color={color} size="md" />
            <h2
              id="category-modal-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
            >
              {editingCategory ? 'Edit Category Page' : 'New Category Page'}
            </h2>
          </div>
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="cat-name-input"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Category name
              </label>
              <span className="text-xs font-mono-tabular text-slate-400">
                {name.length}/{VALIDATION_LIMITS.categoryNameMaxLength}
              </span>
            </div>
            <input
              id="cat-name-input"
              type="text"
              required
              autoFocus
              maxLength={VALIDATION_LIMITS.categoryNameMaxLength}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Design & UI, Engineering, Recipes"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
              Page route: #/category/{previewSlug}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="cat-desc-input"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Description <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <span className="text-xs font-mono-tabular text-slate-400">
                {description.length}/{VALIDATION_LIMITS.categoryDescriptionMaxLength}
              </span>
            </div>
            <textarea
              id="cat-desc-input"
              rows={2}
              maxLength={VALIDATION_LIMITS.categoryDescriptionMaxLength}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description shown at the top of this category page"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 resize-none"
            />
          </div>

          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Accent color
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((c) => {
                const style = CATEGORY_COLOR_STYLES[c];
                const selected = color === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${style.swatch}`} />
                    <span>{style.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Icon</p>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {CATEGORY_ICONS.map((iconName) => {
                const selected = icon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setIcon(iconName)}
                    title={CATEGORY_ICON_LABELS[iconName]}
                    className={`min-h-[44px] flex flex-col items-center justify-center gap-1 py-2 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <CategoryIcon icon={iconName} color={color} size="sm" />
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}

          {editingCategory && onDelete && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 min-h-[44px] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete this category</span>
                </button>
              ) : (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 p-3.5">
                  <p className="text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
                    Delete <strong>{editingCategory.name}</strong>
                    {bookmarkCountInCategory > 0
                      ? ` and all ${bookmarkCountInCategory} saved ${bookmarkCountInCategory === 1 ? 'bookmark' : 'bookmarks'} inside it?`
                      : '?'}
                    {' '}This cannot be undone.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDelete()}
                      disabled={isSaving}
                      className="px-3.5 py-2 min-h-[40px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      {isSaving ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={isSaving}
                      className="px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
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
              disabled={isSaving}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {isSaving
                ? 'Saving...'
                : editingCategory
                  ? 'Save Changes'
                  : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
