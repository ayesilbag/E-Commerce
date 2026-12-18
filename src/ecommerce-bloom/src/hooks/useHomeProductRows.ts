import { useQuery } from '@tanstack/react-query';
import { getHomeProductRows } from '@/services/products.service';
import { UI_CODE } from '@/services/site-settings.service';

export function useHomeProductRows() {
  return useQuery({
    queryKey: ['home-product-rows', UI_CODE],
    queryFn: () => getHomeProductRows(UI_CODE!),
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(UI_CODE),
  });
}
