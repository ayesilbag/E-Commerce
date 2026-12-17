import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ImageIcon } from 'lucide-react';
import {
  formatCategoryName,
  getCategoryIcon,
  getCategoryProductLabel,
  resolveCategoryImageUrl,
} from '@/lib/category-utils';
import type { Category } from '@/types';

interface CategoryCardProps {
  category: Category;
  variant?: 'grid' | 'compact';
}

const CategoryCard = ({ category, variant = 'grid' }: CategoryCardProps) => {
  const Icon = getCategoryIcon(category.name);
  const displayName = formatCategoryName(category.name);
  const imageUrl = resolveCategoryImageUrl(category);
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(imageUrl) && !imageFailed;
  const isCompact = variant === 'compact';

  return (
    <Link
      to={`/category/${encodeURIComponent(category.slug)}`}
      className="group flex flex-col bg-card rounded-2xl border border-border/80 overflow-hidden transition-all duration-200 hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5 p-2 gap-2"
    >
      <div
        className={`relative w-full aspect-square overflow-hidden rounded-xl bg-white border border-border/40 ${
          isCompact ? '' : ''
        }`}
      >
        {showImage ? (
          <img
            src={imageUrl!}
            alt={displayName}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain transition-transform duration-300 ease-out group-hover:scale-105"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-primary/[0.06] text-primary/60">
            <Icon className="w-6 h-6" strokeWidth={1.6} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between px-1.5 pb-1">
        <h3 className="font-bold text-xs text-foreground group-hover:text-primary leading-snug line-clamp-2 tracking-tight transition-colors">
          {displayName}
        </h3>
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/70">
          <span className="text-[11px] text-muted-foreground">
            {getCategoryProductLabel(category.productCount)}
          </span>
          <ChevronRight
            className="w-3.5 h-3.5 text-muted-foreground/50 transition-all duration-200 group-hover:text-primary group-hover:translate-x-0.5"
            strokeWidth={1.75}
          />
        </div>
      </div>
    </Link>
  );
};

export default CategoryCard;
