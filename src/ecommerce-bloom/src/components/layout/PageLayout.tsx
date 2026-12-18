import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export type PageLayoutVariant = 'default' | 'checkout' | 'auth' | 'muted';

type PageLayoutProps = {
  children: ReactNode;
  variant?: PageLayoutVariant;
  mobileBarOffset?: boolean;
  mobileBar?: ReactNode;
  showFooter?: boolean;
  showNavbar?: boolean;
  className?: string;
  mainClassName?: string;
};

const variantBackground: Record<PageLayoutVariant, string> = {
  default: 'bg-background',
  checkout: 'bg-muted/40',
  auth: 'bg-background',
  muted: 'bg-muted/40',
};

const PageLayout = ({
  children,
  variant = 'default',
  mobileBarOffset = false,
  mobileBar,
  showFooter = true,
  showNavbar = true,
  className,
  mainClassName,
}: PageLayoutProps) => (
  <div className={cn('min-h-screen flex flex-col', variantBackground[variant], className)}>
    {showNavbar && <Navbar />}
    <main
      className={cn(
        variant === 'default' && 'page-main',
        variant === 'checkout' && 'page-main-padded',
        variant === 'muted' && 'page-main-padded',
        variant === 'auth' && 'page-main-auth',
        mobileBarOffset && 'mobile-bar-offset',
        mainClassName,
      )}
    >
      {children}
    </main>
    {mobileBar}
    {showFooter && <Footer />}
  </div>
);

export default PageLayout;
