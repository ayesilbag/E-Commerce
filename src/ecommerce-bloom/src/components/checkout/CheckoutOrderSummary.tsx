import { Package } from 'lucide-react';
import { getImageUrl } from '@/lib/product-utils';
import type { Product } from '@/types';

type SummaryCartItem = {
  product: Product;
  quantity: number;
};

type CheckoutOrderSummaryProps = {
  title: string;
  cartItems: SummaryCartItem[];
  cartTotal: number;
  shippingCost: number;
  totalAmount: number;
  cartTotalLabel: string;
  shippingFeeLabel: string;
  grandTotalLabel: string;
  moreItemsNote?: string;
  compact?: boolean;
};

const CheckoutOrderSummary = ({
  title,
  cartItems,
  cartTotal,
  shippingCost,
  totalAmount,
  cartTotalLabel,
  shippingFeeLabel,
  grandTotalLabel,
  moreItemsNote,
  compact = false,
}: CheckoutOrderSummaryProps) => {
  const visibleItems = compact ? cartItems.slice(0, 2) : cartItems.slice(0, 4);
  const hiddenCount = cartItems.length - visibleItems.length;

  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border/60 overflow-hidden">
      <div className="flex items-center gap-2 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-border">
        <Package className="w-4 h-4 text-primary shrink-0" />
        <span className="text-sm font-semibold text-foreground">{title}</span>
        <span className="ml-auto text-xs text-muted-foreground">{cartItems.length} ürün</span>
      </div>

      {!compact && (
        <div className="px-4 sm:px-5 py-4 space-y-4 max-h-72 overflow-y-auto">
          {visibleItems.map((item) => (
            <div key={item.product.id} className="flex gap-3 items-start">
              <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted flex-shrink-0 border border-border">
                <img
                  src={getImageUrl(item.product.image)}
                  alt={item.product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-foreground line-clamp-2 leading-snug font-medium">
                  {item.product.name}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{item.quantity} adet</p>
                <p className="text-sm font-semibold text-foreground mt-1">
                  {((item.product.price || 0) * item.quantity).toFixed(2)} TL
                </p>
              </div>
            </div>
          ))}
          {hiddenCount > 0 && moreItemsNote && (
            <p className="text-xs text-muted-foreground text-center">
              {moreItemsNote.replace('{count}', String(hiddenCount))}
            </p>
          )}
        </div>
      )}

      <div
        className={`px-4 sm:px-5 pb-4 sm:pb-5 space-y-2.5 ${
          compact ? 'pt-4' : 'border-t border-border pt-4'
        }`}
      >
        {!compact && (
          <>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{cartTotalLabel}</span>
              <span className="font-medium text-foreground">{cartTotal.toFixed(2)} TL</span>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{shippingFeeLabel}</span>
              <span className="font-medium text-foreground">{shippingCost.toFixed(2)} TL</span>
            </div>
          </>
        )}
        <div
          className={`flex justify-between font-bold text-foreground ${
            compact ? 'text-sm' : 'text-base pt-2 border-t border-border'
          }`}
        >
          <span>{grandTotalLabel}</span>
          <span className="text-primary">{totalAmount.toFixed(2)} TL</span>
        </div>
      </div>
    </div>
  );
};

export default CheckoutOrderSummary;
