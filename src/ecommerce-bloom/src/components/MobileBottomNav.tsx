import { Link, useLocation } from "react-router-dom";
import { Grid2X2, Heart, Home, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";

const MobileBottomNav = () => {
  const { pathname } = useLocation();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();

  const items = [
    { to: "/", label: "Ana Sayfa", icon: Home, badge: 0 },
    { to: "/categories", label: "Kategoriler", icon: Grid2X2, badge: 0 },
    { to: "/shop", label: "Sepet / Al", icon: ShoppingBag, badge: cartCount },
    { to: "/wishlist", label: "Favoriler", icon: Heart, badge: wishlistCount },
    { to: "/account", label: "Hesabım", icon: User, badge: 0 },
  ];

  return (
    <nav
      aria-label="Mobil alt menü"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-lg border-t border-border/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
    >
      <div className="grid grid-cols-5 h-15 px-1 py-1.5">
        {items.map(({ to, label, icon: Icon, badge }) => {
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                active
                  ? "text-emerald-600 dark:text-emerald-400 font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#0B1F1A] text-emerald-300 text-[10px] font-extrabold flex items-center justify-center">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] leading-none">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
