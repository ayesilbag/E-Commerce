import { Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, Search, ShoppingBag, User } from "lucide-react";

interface MobileBottomNavProps {
  cartCount: number;
  isAuthenticated: boolean;
  onOpenCart: () => void;
}

const MobileBottomNav = ({
  cartCount,
  isAuthenticated,
  onOpenCart,
}: MobileBottomNavProps) => {
  const { pathname } = useLocation();

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  return (
    <nav
      aria-label="Mobil alt menü"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-background/95 backdrop-blur-xl border-t border-border/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16">
        <Link
          to="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            isActive("/") ? "text-primary" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Home size={19} strokeWidth={isActive("/") ? 2.4 : 1.9} />
          <span>Anasayfa</span>
        </Link>

        <Link
          to="/categories"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            isActive("/categor") ? "text-primary" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <LayoutGrid size={19} strokeWidth={isActive("/categor") ? 2.4 : 1.9} />
          <span>Kategoriler</span>
        </Link>

        <Link
          to="/shop"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            isActive("/shop") ? "text-primary" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Search size={19} strokeWidth={isActive("/shop") ? 2.4 : 1.9} />
          <span>Keşfet</span>
        </Link>

        <button
          type="button"
          onClick={onOpenCart}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <div className="relative">
            <ShoppingBag size={19} strokeWidth={1.9} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                {cartCount}
              </span>
            )}
          </div>
          <span>Sepet</span>
        </button>

        <Link
          to={isAuthenticated ? "/account" : "/login"}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            isActive("/account") || isActive("/login")
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <User size={19} strokeWidth={isActive("/account") || isActive("/login") ? 2.4 : 1.9} />
          <span>{isAuthenticated ? "Hesabım" : "Giriş"}</span>
        </Link>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
