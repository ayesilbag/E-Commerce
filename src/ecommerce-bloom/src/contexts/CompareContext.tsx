import { createContext, useContext, useState, type ReactNode } from "react";
import type { Product } from "@/types";
import { toast } from "sonner";

const MAX_COMPARE = 3;

interface CompareContextType {
  compareItems: Product[];
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  toggleCompare: (product: Product) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  isInCompare: (productId: string) => boolean;
}

const CompareContext = createContext<CompareContextType | undefined>(undefined);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const isInCompare = (productId: string) =>
    compareItems.some((item) => item.id === productId);

  const toggleCompare = (product: Product) => {
    setCompareItems((prev) => {
      if (prev.some((p) => p.id === product.id)) {
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length >= MAX_COMPARE) {
        toast.info(`En fazla ${MAX_COMPARE} ürün karşılaştırabilirsiniz.`);
        return prev;
      }
      return [...prev, product];
    });
  };

  const removeFromCompare = (productId: string) => {
    setCompareItems((prev) => prev.filter((p) => p.id !== productId));
  };

  const clearCompare = () => {
    setCompareItems([]);
    setIsModalOpen(false);
  };

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        isModalOpen,
        setIsModalOpen,
        toggleCompare,
        removeFromCompare,
        clearCompare,
        isInCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error("useCompare must be used within a CompareProvider");
  }
  return ctx;
}
