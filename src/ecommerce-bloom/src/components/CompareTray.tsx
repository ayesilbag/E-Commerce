import { Link } from "react-router-dom";
import { useCompare } from "@/contexts/CompareContext";
import { useCart } from "@/contexts/CartContext";
import { cleanProductTitle, getImageUrl } from "@/lib/product-utils";
import { formatCategoryName } from "@/lib/category-utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Scale, ShoppingBag, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";

const CompareTray = () => {
  const {
    compareItems,
    isModalOpen,
    setIsModalOpen,
    removeFromCompare,
    clearCompare,
  } = useCompare();
  const { addToCart } = useCart();

  if (compareItems.length === 0) return null;

  const allSpecNames = Array.from(
    new Set(
      compareItems.flatMap((p) => (p.specifications ?? []).map((s) => s.name))
    )
  ).slice(0, 6);

  return (
    <>
      <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl">
        <div className="rounded-full bg-[#141416]/95 backdrop-blur-xl text-white border border-white/15 shadow-2xl px-3.5 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0">
              <Scale size={15} />
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {compareItems.map((item) => (
                <div key={item.id} className="relative group shrink-0">
                  <div className="w-9 h-9 rounded-full bg-white p-0.5 overflow-hidden border border-white/20">
                    <img
                      src={getImageUrl(item.image)}
                      alt={cleanProductTitle(item.name)}
                      className="w-full h-full object-contain rounded-full"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCompare(item.id)}
                    aria-label="Karşılaştırmadan çıkar"
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
            <span className="text-xs font-semibold text-zinc-300 hidden sm:inline whitespace-nowrap">
              {compareItems.length}/3 ürün
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={() => setIsModalOpen(true)}
              disabled={compareItems.length < 2}
              className="rounded-full bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold h-8 px-4"
            >
              Karşılaştır
            </Button>
            <button
              type="button"
              onClick={clearCompare}
              aria-label="Karşılaştırmayı temizle"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto rounded-3xl p-5 sm:p-7">
          <DialogHeader className="pb-3 border-b border-border">
            <DialogTitle className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
              <Scale className="w-5 h-5 text-primary" />
              Ürün Karşılaştırma ({compareItems.length})
            </DialogTitle>
          </DialogHeader>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="w-32 text-left text-xs font-semibold text-muted-foreground p-3 align-top">
                    Ürün
                  </th>
                  {compareItems.map((item) => (
                    <th key={item.id} className="p-3 align-top min-w-[180px]">
                      <div className="relative bg-[#F4F3EF] dark:bg-muted/40 rounded-2xl p-3 mb-2.5 aspect-square max-h-40 mx-auto flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => removeFromCompare(item.id)}
                          aria-label="Kaldır"
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-card border border-border text-muted-foreground hover:text-destructive flex items-center justify-center"
                        >
                          <X size={12} />
                        </button>
                        <img
                          src={getImageUrl(item.image)}
                          alt={cleanProductTitle(item.name)}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <Link
                        to={`/product/${item.id}`}
                        onClick={() => setIsModalOpen(false)}
                        className="text-xs sm:text-sm font-bold text-foreground hover:text-primary line-clamp-2 text-left block"
                      >
                        {cleanProductTitle(item.name)}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                <tr>
                  <td className="p-3 text-xs font-semibold text-muted-foreground">Fiyat</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="p-3">
                      <span className="text-base font-extrabold text-foreground">
                        ₺{item.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="ml-2 text-xs text-muted-foreground line-through">
                          ₺{item.originalPrice.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-xs font-semibold text-muted-foreground">Kategori</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="p-3 text-xs font-medium text-foreground">
                      {item.category ? formatCategoryName(item.category) : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-xs font-semibold text-muted-foreground">Puan</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="p-3">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold">
                        <Star size={13} className="fill-amber-400 text-amber-400" />
                        {item.rating || "5.0"}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-xs font-semibold text-muted-foreground">Stok</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="p-3 text-xs font-semibold">
                      {item.stock > 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400">Stokta var</span>
                      ) : (
                        <span className="text-rose-500">Tükendi</span>
                      )}
                    </td>
                  ))}
                </tr>
                {allSpecNames.map((specName) => (
                  <tr key={specName}>
                    <td className="p-3 text-xs font-semibold text-muted-foreground">{specName}</td>
                    {compareItems.map((item) => {
                      const val = item.specifications?.find((s) => s.name === specName)?.value;
                      return (
                        <td key={item.id} className="p-3 text-xs text-foreground">
                          {val || "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="p-3 text-xs font-semibold text-muted-foreground">İşlem</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="p-3">
                      <Button
                        type="button"
                        size="sm"
                        onClick={async () => {
                          await addToCart(item);
                          toast.success("Sepete eklendi", { description: cleanProductTitle(item.name) });
                        }}
                        className="w-full rounded-full bg-[#141416] hover:bg-primary dark:bg-primary dark:text-primary-foreground text-white text-xs font-bold h-9 gap-1.5"
                      >
                        <ShoppingBag size={13} />
                        <span>Sepete Ekle</span>
                      </Button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CompareTray;
