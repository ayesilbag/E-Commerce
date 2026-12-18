import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import MobileActionBar from '@/components/layout/MobileActionBar';

type CheckoutMobileBarProps = {
  totalLabel: string;
  totalAmount: number;
  actionLabel: string;
  processingLabel?: string;
  onAction: () => void;
  disabled?: boolean;
  isProcessing?: boolean;
  actionIcon?: ReactNode;
  aboveAction?: ReactNode;
  belowAction?: ReactNode;
};

const CheckoutMobileBar = ({
  totalLabel,
  totalAmount,
  actionLabel,
  processingLabel = 'İşleniyor…',
  onAction,
  disabled = false,
  isProcessing = false,
  actionIcon,
  aboveAction,
  belowAction,
}: CheckoutMobileBarProps) => (
  <MobileActionBar innerClassName="space-y-3">
    {aboveAction}
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground truncate">{totalLabel}</p>
        <p className="text-lg font-bold text-primary leading-tight">
          {totalAmount.toFixed(2)} TL
        </p>
      </div>
      <Button
        onClick={onAction}
        disabled={disabled || isProcessing}
        className="shrink-0 rounded-xl h-12 px-5 text-sm font-semibold shadow-lg shadow-primary/20 min-w-[9.5rem] max-w-[55%]"
      >
        {isProcessing ? (
          <span className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="truncate">{processingLabel}</span>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            {actionIcon}
            <span className="truncate">{actionLabel}</span>
          </span>
        )}
      </Button>
    </div>
    {belowAction}
  </MobileActionBar>
);

export default CheckoutMobileBar;
