import {
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  Film,
  Folder,
  Globe,
  Heart,
  Music,
  Palette,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import { CategoryColor, CategoryIconName } from '../types/bookmarks';

export const CATEGORY_COLOR_STYLES: Record<
  CategoryColor,
  {
    label: string;
    swatch: string;
    iconBg: string;
    iconText: string;
  }
> = {
  cobalt: {
    label: 'Cobalt',
    swatch: 'bg-blue-600',
    iconBg: 'bg-blue-50 dark:bg-blue-950/60',
    iconText: 'text-blue-700 dark:text-blue-400',
  },
  emerald: {
    label: 'Emerald',
    swatch: 'bg-emerald-600',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    iconText: 'text-emerald-700 dark:text-emerald-400',
  },
  amber: {
    label: 'Amber',
    swatch: 'bg-amber-600',
    iconBg: 'bg-amber-50 dark:bg-amber-950/60',
    iconText: 'text-amber-700 dark:text-amber-400',
  },
  rose: {
    label: 'Rose',
    swatch: 'bg-rose-600',
    iconBg: 'bg-rose-50 dark:bg-rose-950/60',
    iconText: 'text-rose-700 dark:text-rose-400',
  },
  violet: {
    label: 'Violet',
    swatch: 'bg-violet-600',
    iconBg: 'bg-violet-50 dark:bg-violet-950/60',
    iconText: 'text-violet-700 dark:text-violet-400',
  },
  slate: {
    label: 'Slate',
    swatch: 'bg-slate-600',
    iconBg: 'bg-slate-100 dark:bg-slate-800/80',
    iconText: 'text-slate-700 dark:text-slate-300',
  },
  teal: {
    label: 'Teal',
    swatch: 'bg-teal-600',
    iconBg: 'bg-teal-50 dark:bg-teal-950/60',
    iconText: 'text-teal-700 dark:text-teal-400',
  },
  orange: {
    label: 'Orange',
    swatch: 'bg-orange-600',
    iconBg: 'bg-orange-50 dark:bg-orange-950/60',
    iconText: 'text-orange-700 dark:text-orange-400',
  },
};

export const CATEGORY_ICON_LABELS: Record<CategoryIconName, string> = {
  folder: 'Folder',
  code: 'Code',
  palette: 'Design',
  book: 'Reading',
  wrench: 'Tools',
  globe: 'Web',
  briefcase: 'Work',
  compass: 'Explore',
  music: 'Audio',
  film: 'Media',
  'shopping-bag': 'Shopping',
  heart: 'Favorites',
};

interface CategoryIconProps {
  icon: CategoryIconName;
  color: CategoryColor;
  size?: 'sm' | 'md' | 'lg';
}

export function CategoryIcon({ icon, color, size = 'md' }: CategoryIconProps) {
  const palette = CATEGORY_COLOR_STYLES[color] ?? CATEGORY_COLOR_STYLES.cobalt;

  const boxClass =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg'
      : size === 'lg'
        ? 'w-11 h-11 rounded-xl'
        : 'w-8 h-8 rounded-lg';

  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  const renderGlyph = () => {
    switch (icon) {
      case 'code':
        return <Code2 className={iconClass} />;
      case 'palette':
        return <Palette className={iconClass} />;
      case 'book':
        return <BookOpen className={iconClass} />;
      case 'wrench':
        return <Wrench className={iconClass} />;
      case 'globe':
        return <Globe className={iconClass} />;
      case 'briefcase':
        return <Briefcase className={iconClass} />;
      case 'compass':
        return <Compass className={iconClass} />;
      case 'music':
        return <Music className={iconClass} />;
      case 'film':
        return <Film className={iconClass} />;
      case 'shopping-bag':
        return <ShoppingBag className={iconClass} />;
      case 'heart':
        return <Heart className={iconClass} />;
      case 'folder':
      default:
        return <Folder className={iconClass} />;
    }
  };

  return (
    <span
      className={`${boxClass} ${palette.iconBg} ${palette.iconText} inline-flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
}
