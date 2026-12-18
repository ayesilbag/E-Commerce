import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type MobileActionBarProps = {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
};

const MobileActionBar = ({ children, className, innerClassName }: MobileActionBarProps) => (
  <div className={cn('mobile-action-bar', className)}>
    <div className={cn('mobile-action-bar-inner', innerClassName)}>{children}</div>
  </div>
);

export default MobileActionBar;
