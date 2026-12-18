export const ProductCardSkeleton = () => (
  <div className="bg-card rounded-3xl border border-border/80 p-2.5 flex flex-col animate-pulse">
    <div className="aspect-[4/3] sm:aspect-square rounded-2xl bg-muted/80" />
    <div className="pt-3 px-1.5 pb-1 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="h-4 w-12 rounded-full bg-muted" />
        <div className="h-3 w-14 rounded bg-muted" />
      </div>
      <div className="space-y-1.5">
        <div className="h-3.5 w-11/12 rounded bg-muted" />
        <div className="h-3.5 w-2/3 rounded bg-muted" />
      </div>
      <div className="pt-3 border-t border-border/60 flex items-center justify-between">
        <div className="h-5 w-20 rounded bg-muted" />
        <div className="h-8 w-24 rounded-full bg-muted" />
      </div>
    </div>
  </div>
);

export const ShopGridSkeleton = ({ count = 8 }: { count?: number }) => (
  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);

export const CategoryGridSkeleton = ({ count = 10 }: { count?: number }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="bg-card rounded-xl border border-border/80 overflow-hidden animate-pulse min-h-[140px]"
      >
        <div className="h-24 bg-muted/80" />
        <div className="p-3.5 space-y-2.5">
          <div className="h-3.5 w-3/4 rounded bg-muted" />
          <div className="pt-2 border-t border-border/60 flex justify-between">
            <div className="h-3 w-14 rounded bg-muted" />
            <div className="h-3 w-4 rounded bg-muted" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const ProductDetailSkeleton = () => (
  <section className="py-6 sm:py-10 animate-pulse">
    <div className="container-custom px-4 sm:px-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12">
        <div className="lg:col-span-5 space-y-4">
          <div className="aspect-square rounded-2xl bg-muted/80 border border-border" />
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-xl bg-muted/80" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-7 space-y-5">
          <div className="h-6 w-28 rounded-full bg-muted" />
          <div className="space-y-2.5">
            <div className="h-8 w-4/5 rounded-lg bg-muted" />
            <div className="h-8 w-2/5 rounded-lg bg-muted" />
          </div>
          <div className="h-5 w-44 rounded bg-muted" />
          <div className="h-10 w-36 rounded-lg bg-muted" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-9 w-16 rounded-full bg-muted" />
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <div className="h-12 flex-1 rounded-full bg-muted" />
            <div className="h-12 w-32 rounded-full bg-muted" />
            <div className="h-12 w-12 rounded-full bg-muted" />
          </div>
          <div className="h-24 rounded-2xl bg-muted/70" />
        </div>
      </div>
    </div>
  </section>
);
