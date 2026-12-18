import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ChevronRight,
  LogOut,
  Headphones,
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "./ui/sheet";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getImageUrl } from "@/lib/product-utils";
import { useCategories } from "@/hooks/useCategories";
import type { FooterLink, NavbarUiContent } from "@/types";
import CartSidebar from "./CartSidebar";
import WishlistSidebar from "./WishlistSidebar";
import { ThemeToggle } from "./ThemeToggle";
import { preventAutoFocusScroll } from "@/lib/focus-utils";

const CORPORATE_PATH_PREFIXES = ["/about", "/contact", "/privacy", "/delivery-returns", "/track-order"];

function isCorporateLink(href: string): boolean {
  const path = href.split("#")[0].split("?")[0].toLowerCase();
  return CORPORATE_PATH_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function resolveNavLinks(
  primaryLinks: FooterLink[],
  utilityLinks: FooterLink[] = [],
): { shopLinks: FooterLink[]; utilityLinks: FooterLink[] } {
  if (utilityLinks.length > 0) {
    return { shopLinks: primaryLinks, utilityLinks };
  }

  const shop: FooterLink[] = [];
  const utility: FooterLink[] = [];
  for (const link of primaryLinks) {
    if (isCorporateLink(link.href)) {
      utility.push(link);
    } else {
      shop.push(link);
    }
  }
  return { shopLinks: shop, utilityLinks: utility };
}

function pathMatches(currentPath: string, href: string): boolean {
  const target = href.split("#")[0].split("?")[0];
  if (target === "/") return currentPath === "/";
  return currentPath === target || currentPath.startsWith(`${target}/`);
}

function linkBasePath(href: string): string {
  return href.split("#")[0].split("?")[0];
}

function resolveShopEntry(
  shopLinks: FooterLink[],
  shopSectionTitle?: string | null,
): { main: FooterLink; extras: FooterLink[] } {
  const main =
    shopLinks.find((link) => linkBasePath(link.href) === "/shop") ??
    ({
      label: shopSectionTitle?.trim() || "Tüm Ürünler",
      href: "/shop",
    } satisfies FooterLink);

  const extras = shopLinks.filter(
    (link) => link !== main && linkBasePath(link.href) !== "/shop",
  );

  return { main, extras };
}

const navTabClass = (isActive: boolean) =>
  `shrink-0 px-3 py-1 text-sm font-medium transition-colors border-b-2 ${
    isActive
      ? "text-primary border-primary"
      : "text-muted-foreground border-transparent hover:text-primary hover:border-primary/40"
  }`;

const NavAction = ({
  icon,
  label,
  badge,
  onClick,
  className = "",
}: {
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick?: () => void;
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative flex flex-col items-center gap-0.5 px-2 py-1 text-muted-foreground hover:text-primary transition-colors min-w-[52px] ${className}`}
  >
    <span className="relative">
      {icon}
      {badge != null && badge > 0 && (
        <span className="absolute -top-1.5 -right-2 bg-primary text-primary-foreground text-[10px] font-semibold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </span>
    <span className="text-[11px] font-medium leading-none hidden lg:block">{label}</span>
  </button>
);

const Navbar = () => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const { cartCount, isCartOpen, setCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { data: categories = [] } = useCategories();
  const settings = useSiteSettings();
  const nav = settings.storefrontContent?.navbar;
  const siteName = settings.siteName;
  const logoUrl = settings.logoUrl ? getImageUrl(settings.logoUrl) : null;
  const showSearch = Boolean(nav?.searchPlaceholder);
  const showCategories = Boolean(nav?.categoriesLabel) && categories.length > 0;

  const { shopLinks, utilityLinks } = useMemo(
    () => resolveNavLinks(nav?.primaryLinks ?? [], nav?.utilityLinks ?? []),
    [nav?.primaryLinks, nav?.utilityLinks],
  );

  const { main: shopLink, extras: extraShopLinks } = useMemo(
    () => resolveShopEntry(shopLinks, nav?.shopSectionTitle),
    [shopLinks, nav?.shopSectionTitle],
  );

  const showBottomNav = Boolean(nav);
  const showUtilityBar = utilityLinks.length > 0;

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY < lastScrollY) {
        setIsHidden(false);
      } else if (currentScrollY > 100 && currentScrollY > lastScrollY) {
        setIsHidden(true);
      }

      setLastScrollY(currentScrollY);
      setIsScrolled(currentScrollY > 10);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const accountLabel = isAuthenticated ? nav?.accountLabel : nav?.loginLabel;

  return (
    <header
      className={`sticky top-0 z-40 bg-background border-b border-border transition-transform duration-300 ease-in-out ${
        isHidden ? "-translate-y-full" : "translate-y-0"
      } ${isScrolled ? "shadow-sm" : ""}`}
    >
      {showUtilityBar && (
        <div className="hidden lg:block border-b border-border/60 bg-muted/30">
          <div className="container-custom">
            <div className="flex items-center justify-end gap-4 h-8">
              {utilityLinks.map((link) => (
                <Link
                  key={`${link.href}-${link.label}`}
                  to={link.href}
                  className="text-xs text-muted-foreground hover:text-primary transition-colors whitespace-nowrap"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="container-custom">
        <div className="flex items-center justify-between gap-2 h-14 xs:h-16 lg:h-[72px]">
          <Link to="/" className="flex items-center shrink-0">
            {logoUrl ? (
              <>
                <img
                  src={logoUrl}
                  alt={siteName}
                  className="h-9 w-9 object-contain lg:hidden"
                />
                <img
                  src={logoUrl}
                  alt={siteName}
                  className="hidden lg:block h-12 w-auto max-h-12"
                />
              </>
            ) : siteName ? (
              <span className="font-bold text-lg lg:text-xl truncate tracking-tight">{siteName}</span>
            ) : null}
          </Link>

          {showSearch && (
            <div className="hidden lg:flex flex-1 max-w-2xl mx-4 xl:mx-8">
              <div className="relative w-full">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-primary pointer-events-none"
                />
                <Input
                  type="text"
                  placeholder={nav!.searchPlaceholder!}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleKeyPress}
                  className="w-full h-10 pl-10 pr-4 text-sm rounded-full bg-muted/50 border-transparent focus:border-primary/30 focus:bg-background focus:ring-primary/20"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-0.5 md:gap-1">
            {accountLabel && (
              <NavAction
                icon={<User size={20} strokeWidth={1.75} />}
                label={accountLabel}
                onClick={() => navigate(isAuthenticated ? "/account" : "/login")}
                className="hidden lg:flex"
              />
            )}

            {nav?.wishlistLabel && (
              <NavAction
                icon={<Heart size={20} strokeWidth={1.75} />}
                label={nav.wishlistLabel}
                badge={wishlistCount}
                onClick={() => setIsWishlistOpen(true)}
                className="hidden lg:flex"
              />
            )}

            {nav?.cartLabel && (
              <NavAction
                icon={<ShoppingBag size={20} strokeWidth={1.75} />}
                label={nav.cartLabel}
                badge={cartCount}
                onClick={() => setCartOpen(true)}
                className="hidden lg:flex"
              />
            )}

            <ThemeToggle />

            {isMobile && nav && (
              <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9 xs:h-10 xs:w-10">
                    <Menu size={18} />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  className="bg-background border-l border-border p-0 rounded-l-xl w-[280px] sm:w-[320px] max-h-screen overflow-y-auto"
                  side="right"
                  onCloseAutoFocus={preventAutoFocusScroll}
                >
                  <MobileNavigation
                    nav={nav}
                    shopLink={shopLink}
                    extraShopLinks={extraShopLinks}
                    utilityLinks={utilityLinks}
                    categories={categories}
                    onClose={() => setIsDrawerOpen(false)}
                    onOpenCart={() => {
                      setIsDrawerOpen(false);
                      setCartOpen(true);
                    }}
                    onOpenWishlist={() => {
                      setIsDrawerOpen(false);
                      setIsWishlistOpen(true);
                    }}
                    cartCount={cartCount}
                    wishlistCount={wishlistCount}
                    isAuthenticated={isAuthenticated}
                    user={user}
                    siteName={siteName}
                    logoUrl={logoUrl}
                  />
                </SheetContent>
              </Sheet>
            )}
          </div>
        </div>

        {showBottomNav && (
          <div className="hidden lg:flex items-center gap-1 py-2 border-t border-border/60 min-h-[44px]">
            {showCategories && (
              <div className="relative group shrink-0">
                <button
                  type="button"
                  className="flex items-center gap-1.5 px-2 py-1 text-sm font-semibold text-foreground hover:text-primary transition-colors"
                >
                  <Menu size={16} />
                  <span>{nav!.categoriesLabel}</span>
                </button>

                <div className="absolute top-full left-0 mt-1 w-56 bg-popover rounded-lg shadow-lg border border-border py-1 z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                  <div className="max-h-80 overflow-y-auto">
                    <Link
                      to={shopLink.href}
                      className="flex items-center justify-between px-4 py-2 hover:bg-accent text-sm font-semibold text-foreground hover:text-primary transition-colors border-b border-border/60"
                    >
                      <span>{shopLink.label}</span>
                      <ChevronRight size={12} />
                    </Link>
                    {categories.map((category) => (
                      <Link
                        key={category.id}
                        to={`/category/${encodeURIComponent(category.slug)}`}
                        className="flex items-center justify-between px-4 py-2 hover:bg-accent text-sm text-muted-foreground hover:text-primary transition-colors"
                      >
                        <span>{category.name}</span>
                        <ChevronRight size={12} />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <nav className="flex items-center gap-1 overflow-x-auto flex-1 scrollbar-none">
              <Link
                to={shopLink.href}
                className={navTabClass(pathMatches(location.pathname, shopLink.href))}
              >
                {shopLink.label}
              </Link>

              {categories.slice(0, 10).map((category) => {
                const categoryPath = `/category/${encodeURIComponent(category.slug)}`;
                const isActive = pathMatches(location.pathname, categoryPath);
                return (
                  <Link
                    key={category.id}
                    to={categoryPath}
                    className={navTabClass(isActive)}
                  >
                    {category.name}
                  </Link>
                );
              })}
            </nav>

            {extraShopLinks.length > 0 && (
              <div className="flex items-center gap-3 shrink-0 ml-auto pl-4 border-l border-border/60">
                {extraShopLinks.map((link) => {
                  const isActive = pathMatches(location.pathname, link.href);
                  return (
                    <Link
                      key={`${link.href}-${link.label}`}
                      to={link.href}
                      className={`text-sm font-semibold whitespace-nowrap transition-colors ${
                        isActive ? "text-primary" : "text-foreground hover:text-primary"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <CartSidebar
        open={isCartOpen}
        onClose={() => setCartOpen(false)}
      />

      <WishlistSidebar
        open={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
      />
    </header>
  );
};

type CategoryItem = { id: string; name: string; slug: string };

const MobileNavigation = ({
  nav,
  shopLink,
  extraShopLinks,
  utilityLinks,
  categories,
  onClose,
  onOpenCart,
  onOpenWishlist,
  cartCount,
  wishlistCount,
  isAuthenticated,
  user,
  siteName,
  logoUrl,
}: {
  nav: NavbarUiContent;
  shopLink: FooterLink;
  extraShopLinks: FooterLink[];
  utilityLinks: FooterLink[];
  categories: CategoryItem[];
  onClose: () => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  cartCount: number;
  wishlistCount: number;
  isAuthenticated: boolean;
  user: { fullName?: string | null } | null;
  siteName: string;
  logoUrl: string | null;
}) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const showShopSection = Boolean(nav.shopSectionTitle);
  const showAccountSection = Boolean(nav.accountSectionTitle);
  const showUtilitySection = utilityLinks.length > 0;

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery)}`);
      onClose();
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    onClose();
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
    onClose();
  };

  const greetingName =
    user?.fullName?.split(" ")[0] ||
    nav.guestNameFallback ||
    null;

  return (
    <div className="flex flex-col h-full p-4 xs:p-6 text-foreground overflow-y-auto bg-background">
      <div className="flex justify-between items-center mb-6 xs:mb-8">
        <button onClick={onClose} className="flex items-center gap-2 min-w-0">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={siteName}
              className="h-10 w-10 object-contain shrink-0"
            />
          ) : null}
          {siteName && <span className="font-semibold text-sm truncate">{siteName}</span>}
        </button>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X size={20} />
          </Button>
        </div>
      </div>

      {nav.searchPlaceholder && (
        <div className="mb-6">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary" />
            <Input
              type="text"
              placeholder={nav.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyPress}
              className="w-full h-10 pl-10 pr-4 rounded-full bg-muted/50 border-transparent"
            />
          </div>
        </div>
      )}

      <div className="flex-1">
        {showShopSection && (
          <nav className="mb-8">
            <h3 className="text-muted-foreground text-xs xs:text-sm font-semibold mb-3 uppercase tracking-wider px-2">
              {nav.shopSectionTitle}
            </h3>
            <div className="flex flex-col gap-1">
              <button
                onClick={() => handleNavigate(shopLink.href)}
                className="w-full text-left px-3 py-2.5 rounded-md text-sm hover:bg-accent transition-colors font-semibold text-primary"
              >
                {shopLink.label}
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => handleNavigate(`/category/${encodeURIComponent(category.slug)}`)}
                  className="w-full text-left px-3 py-2.5 rounded-md text-sm hover:bg-accent transition-colors"
                >
                  {category.name}
                </button>
              ))}
              {extraShopLinks.map((link) => (
                <button
                  key={`${link.href}-${link.label}`}
                  onClick={() => handleNavigate(link.href)}
                  className="w-full text-left px-3 py-2.5 rounded-md text-sm hover:bg-accent transition-colors font-medium"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </nav>
        )}

        {showAccountSection && (
          <div className="space-y-2 mb-8">
            <h3 className="text-muted-foreground text-xs xs:text-sm font-semibold mb-3 uppercase tracking-wider px-2">
              {nav.accountSectionTitle}
            </h3>

            {isAuthenticated ? (
              <>
                {nav.greetingPrefix && greetingName && (
                  <div className="px-3 py-2 text-muted-foreground text-sm">
                    {nav.greetingPrefix} {greetingName}
                  </div>
                )}
                {nav.accountLabel && (
                  <button
                    onClick={() => handleNavigate("/account")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm bg-muted/50 hover:bg-accent transition-colors border border-border font-medium"
                  >
                    <User size={18} />
                    <span>{nav.accountLabel}</span>
                  </button>
                )}
                {nav.wishlistLabel && (
                  <button
                    onClick={() => handleNavigate("/wishlist")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm bg-muted/50 hover:bg-accent transition-colors border border-border font-medium"
                  >
                    <Heart size={18} />
                    <span className="flex-1 text-left">{nav.wishlistLabel}</span>
                    {wishlistCount > 0 && (
                      <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full font-semibold">
                        {wishlistCount}
                      </span>
                    )}
                  </button>
                )}
                {nav.logoutLabel && (
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-red-500 bg-muted/50 hover:bg-red-500/10 transition-colors border border-red-500/30 font-medium"
                  >
                    <LogOut size={18} />
                    <span>{nav.logoutLabel}</span>
                  </button>
                )}
              </>
            ) : (
              <>
                {nav.loginLabel && (
                  <button
                    onClick={() => handleNavigate("/login")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm bg-muted/50 hover:bg-accent transition-colors border border-border font-medium"
                  >
                    <User size={18} />
                    <span>{nav.loginLabel}</span>
                  </button>
                )}
                {nav.registerLabel && (
                  <button
                    onClick={() => handleNavigate("/register")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm bg-muted/50 hover:bg-accent transition-colors border border-border font-medium"
                  >
                    <User size={18} />
                    <span>{nav.registerLabel}</span>
                  </button>
                )}
              </>
            )}

            {!isAuthenticated && nav.wishlistLabel && (
              <button
                onClick={onOpenWishlist}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm bg-muted/50 hover:bg-accent transition-colors border border-border font-medium"
              >
                <Heart size={18} />
                <span className="flex-1 text-left">{nav.wishlistLabel}</span>
                {wishlistCount > 0 && (
                  <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full font-semibold">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            {nav.cartLabel && (
              <button
                onClick={onOpenCart}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm bg-primary text-primary-foreground hover:opacity-90 transition-opacity font-medium mt-4"
              >
                <ShoppingBag size={18} />
                <span className="flex-1 text-left">{nav.cartLabel}</span>
                {cartCount > 0 && (
                  <span className="bg-primary-foreground/20 text-primary-foreground text-xs px-2 py-0.5 rounded-full font-semibold">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
          </div>
        )}

        {showUtilitySection && (
          <nav className="pt-4 border-t border-border">
            <h3 className="text-muted-foreground text-xs xs:text-sm font-semibold mb-3 uppercase tracking-wider px-2 flex items-center gap-1.5">
              <Headphones size={14} />
              Yardım & Bilgi
            </h3>
            <div className="flex flex-col gap-1">
              {utilityLinks.map((link) => (
                <button
                  key={`${link.href}-${link.label}`}
                  onClick={() => handleNavigate(link.href)}
                  className="w-full text-left px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
};

export default Navbar;
