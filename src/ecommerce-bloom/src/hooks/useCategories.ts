import { useQuery } from '@tanstack/react-query';
import { getCategories } from '@/services/categories.service';
import { sortCategoriesForDisplay } from '@/lib/category-utils';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const data = await getCategories();
      return sortCategoriesForDisplay(data.filter((c) => c.isActive));
    },
    staleTime: 5 * 60 * 1000,
  });
}
