import { useState, useEffect, useMemo, useRef } from "react";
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
  ChevronLeft,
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
import { getImageUrl, cleanProductTitle } from "@/lib/product-utils";
import { addRecentSearch, clearRecentSearches, getRecentSearches } from "@/lib/recent-searches";
import { useCategories } from "@/hooks/useCategories";
import { getProducts } from "@/services/products.service";
import { formatCategoryName } from "@/lib/category-utils";
import type { FooterLink, NavbarUiContent, Product } from "@/types";
import CartSidebar from "./CartSidebar";
import WishlistSidebar from "./WishlistSidebar";
import MobileBottomNav from "./MobileBottomNav";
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
  const [recentSearches, setRecentSearches] = useState<string[]>(() => getRecentSearches());
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = useRef(0);
  const { cartCount, isCartOpen, setCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { data: categories = [] } = useCategories();
  const categoriesNavRef = useRef<HTMLElement>(null);
  const [canScrollCatsLeft, setCanScrollCatsLeft] = useState(false);
  const [canScrollCatsRight, setCanScrollCatsRight] = useState(false);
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
  const primaryLinks = shopLinks;

  const { main: shopLink, extras: extraShopLinks } = useMemo(
    () => resolveShopEntry(shopLinks, nav?.shopSectionTitle),
    [shopLinks, nav?.shopSectionTitle],
  );

  const showBottomNav = Boolean(nav);
  const showUtilityBar = utilityLinks.length > 0;

  useEffect(() => {
    const el = categoriesNavRef.current;
    if (!el) return;
    const updateScrollState = () => {
      setCanScrollCatsLeft(el.scrollLeft > 2);
      setCanScrollCatsRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 2);
    };
    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [categories]);

  const scrollCategories = (dir: "left" | "right") => {
    const el = categoriesNavRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "left" ? -240 : 240, behavior: "smooth" });
  };

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY < lastScrollY.current) {
        setIsHidden(false);
      } else if (currentScrollY > 120 && currentScrollY > lastScrollY.current) {
        setIsHidden(true);
      }

      lastScrollY.current = currentScrollY;
      setIsScrolled(currentScrollY > 10);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSearch = (overrideQuery?: string) => {
    const q = (overrideQuery ?? searchQuery).trim();
    if (q) {
      setRecentSearches(addRecentSearch(q));
      setIsSearchOpen(false);
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    }
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await getProducts({ search: trimmed, page: 1, limit: 6 });
        if (!cancelled) {
          setSearchResults(res.items);
          setIsSearchOpen(true);
        }
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSearchOpen(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const accountLabel = isAuthenticated ? nav?.accountLabel : nav?.loginLabel;

  return (
    <>
    <header
      className={`sticky top-0 z-40 bg-white/95 dark:bg-background/95 backdrop-blur-md border-b border-border/80 transition-transform duration-300 ease-in-out ${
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
      <div className="bg-primary/[0.08] border-b border-primary/15 text-foreground/85 text-[11px] sm:text-xs py-1.5 px-3 text-center font-medium tracking-wide">
        <span className="text-primary font-bold">Sıfır Risk Güvencesi</span>
        <span className="mx-2 opacity-40">•</span>
        <span>3D Secure &amp; iyzico</span>
        <span className="hidden sm:inline mx-2 opacity-40">•</span>
        <span className="hidden sm:inline">14 Gün Koşulsuz İade</span>
      </div>
      <div className="container-custom">
        <div className="flex items-center justify-between h-14 xs:h-16 md:h-20">
          <Link to="/" className="flex items-center shrink-0 group py-1">
            {logoUrl ? (
              <>
                <img
                  src={logoUrl}
                  alt={siteName}
                  className="h-10 sm:h-11 w-auto max-w-[185px] object-contain md:hidden mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180 contrast-[1.04] transition-transform duration-200 group-hover:scale-[1.02]"
                />
                <img
                  src={logoUrl}
                  alt={siteName}
                  className="hidden md:block h-12 lg:h-14 w-auto max-w-[235px] object-contain mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180 contrast-[1.04] transition-transform duration-200 group-hover:scale-[1.02]"
                />
              </>
            ) : siteName ? (
              <span className="font-bold text-lg lg:text-xl truncate tracking-tight">{siteName}</span>
            ) : null}
          </Link>

          {showSearch && (
          <div ref={searchContainerRef} className="hidden md:flex flex-1 max-w-xl mx-3 md:mx-6 lg:mx-10 relative">
            <div className="relative w-full flex items-center rounded-full bg-muted/65 hover:bg-muted/90 focus-within:bg-card border border-border/80 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15 transition-all shadow-2xs">
              <Input
                ref={searchInputRef}
                type="text"
                placeholder={nav!.searchPlaceholder!}
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyPress}
                className="w-full h-10 md:h-11 pl-4 pr-20 text-sm bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/75"
              />
              {!searchQuery && (
                <kbd className="hidden lg:inline-flex items-center gap-0.5 absolute right-11 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md bg-background/80 border border-border text-[10px] font-semibold text-muted-foreground pointer-events-none">
                  ⌘K
                </kbd>
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults([]);
                    setIsSearchOpen(false);
                  }}
                  aria-label="Aramayı temizle"
                  className="absolute right-11 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                >
                  <X size={14} />
                </button>
              )}
              <button
                onClick={() => handleSearch()}
                aria-label="Ara"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-primary text-primary-foreground hover:opacity-90 flex items-center justify-center transition-all cursor-pointer shadow-xs"
              >
                <Search size={15} />
              </button>
            </div>

            {isSearchOpen && searchQuery.trim().length < 2 && (recentSearches.length > 0 || categories.length > 0) && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-popover rounded-2xl border border-border shadow-2xl p-4 z-50 space-y-4">
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Son Aramalar
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          clearRecentSearches();
                          setRecentSearches([]);
                        }}
                        className="text-[11px] font-semibold text-muted-foreground hover:text-destructive transition-colors"
                      >
                        Temizle
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            setSearchQuery(term);
                            handleSearch(term);
                          }}
                          className="px-3 py-1 rounded-full bg-muted/70 hover:bg-primary/10 hover:text-primary text-xs font-medium text-foreground transition-colors"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {categories.length > 0 && (
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      Popüler Kategoriler
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {categories.slice(0, 6).map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/category/${encodeURIComponent(cat.slug)}`}
                          onClick={() => setIsSearchOpen(false)}
                          className="px-3 py-1 rounded-full border border-border/80 bg-card hover:border-primary/50 hover:text-primary text-xs font-medium text-foreground transition-colors"
                        >
                          {formatCategoryName(cat.name)}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {isSearchOpen && searchQuery.trim().length >= 2 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-popover rounded-2xl border border-border shadow-2xl overflow-hidden z-50">
                {isSearching ? (
                  <div className="p-4 space-y-2.5">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-3 animate-pulse">
                        <div className="w-11 h-11 rounded-xl bg-muted shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-3 bg-muted rounded w-3/4" />
                          <div className="h-3 bg-muted rounded w-1/3" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : searchResults.length > 0 ? (
                  <>
                    <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
                      {searchResults.map((item) => (
                        <Link
                          key={item.id}
                          to={`/product/${item.id}`}
                          onClick={() => setIsSearchOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-muted/70 transition-colors"
                        >
                          <div className="w-11 h-11 rounded-xl bg-[#F4F3EF] dark:bg-muted/50 border border-border/60 p-1 shrink-0 overflow-hidden">
                            <img
                              src={getImageUrl(item.image)}
                              alt={cleanProductTitle(item.name)}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-foreground line-clamp-1">
                              {cleanProductTitle(item.name)}
                            </p>
                            {item.category && (
                              <p className="text-[11px] text-muted-foreground line-clamp-1">
                                {formatCategoryName(item.category)}
                              </p>
                            )}
                          </div>
                          <span className="text-xs font-extrabold text-foreground shrink-0">
                            ₺{item.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </Link>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSearch()}
                      className="w-full py-2.5 px-4 bg-muted/60 hover:bg-muted text-xs font-bold text-primary flex items-center justify-center gap-1 border-t border-border/80 transition-colors"
                    >
                      <span>&ldquo;{searchQuery.trim()}&rdquo; için tüm sonuçları gör</span>
                      <ChevronRight size={13} />
                    </button>
                  </>
                ) : (
                  <div className="p-5 text-center text-xs text-muted-foreground">
                    &ldquo;{searchQuery.trim()}&rdquo; ile eşleşen ürün bulunamadı.
                  </div>
                )}
              </div>
            )}
          </div>
          )}

          <div className="flex items-center gap-1.5 md:gap-2">
            {accountLabel && (
            <Button
              variant="ghost"
              className="hidden md:flex items-center gap-2 text-foreground/85 hover:text-foreground hover:bg-muted/80 border border-border/70 px-3.5 py-2 rounded-full h-10 transition-all text-xs md:text-sm font-medium"
              onClick={() => navigate(isAuthenticated ? '/account' : '/login')}
            >
              <User size={15} className="text-primary" />
              <span className="hidden md:inline">{accountLabel}</span>
            </Button>
            )}

            {nav?.wishlistLabel && (
            <Button
              variant="ghost"
              className="hidden md:flex items-center gap-2 text-foreground/85 hover:text-foreground hover:bg-muted/80 border border-border/70 px-3.5 py-2 rounded-full h-10 relative transition-all text-xs md:text-sm font-medium"
              onClick={() => setIsWishlistOpen(true)}
            >
              <Heart size={15} className="text-rose-500" />
              <span className="hidden lg:inline">{nav.wishlistLabel}</span>
              {wishlistCount > 0 && (
                <span className="bg-rose-500 text-white text-[11px] font-bold rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Button>
            )}

            {nav?.cartLabel && (
            <Button
              className="hidden md:flex items-center gap-2 bg-primary hover:opacity-90 text-primary-foreground px-4 py-2 rounded-full h-10 relative shadow-sm hover:shadow-md transition-all text-xs md:text-sm font-semibold"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag size={15} />
              <span className="hidden lg:inline">{nav.cartLabel}</span>
              {cartCount > 0 && (
                <span className="bg-emerald-400 text-[#071914] text-[11px] font-extrabold rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Button>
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
        <div className="hidden md:flex items-center gap-2 lg:gap-3 py-1.5 border-t border-border/80">
          <Link
            to={shopLink.href}
            className={`shrink-0 flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              pathMatches(location.pathname, shopLink.href)
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "bg-muted text-foreground hover:text-primary"
            }`}
          >
            {shopLink.label}
          </Link>

          {showCategories && (
            <Link
              to="/categories"
              className="shrink-0 flex items-center gap-1 px-3 py-1 rounded-full border border-border text-xs font-semibold hover:border-primary/40 hover:text-primary transition-all whitespace-nowrap"
            >
              <Menu size={14} />
              <span>{nav!.categoriesLabel}</span>
            </Link>
          )}

          {categories.length > 0 && (
            <>
              <span className="h-4 w-px bg-border shrink-0" />
              <div className="relative flex items-center flex-1 min-w-0">
                {canScrollCatsLeft && (
                  <button
                    type="button"
                    onClick={() => scrollCategories("left")}
                    aria-label="Kategorileri sola kaydır"
                    className="shrink-0 mr-1 w-6 h-6 rounded-full bg-card border border-border hover:border-primary/50 text-foreground flex items-center justify-center shadow-2xs transition-colors"
                  >
                    <ChevronLeft size={13} />
                  </button>
                )}
                <nav
                  ref={categoriesNavRef}
                  aria-label="Kategoriler"
                  className="flex items-center gap-0.5 lg:gap-1 overflow-x-auto flex-1 min-w-0"
                  style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                >
                  {categories.map((category) => {
                    const categoryPath = `/category/${encodeURIComponent(category.slug)}`;
                    const isActive = pathMatches(location.pathname, categoryPath);
                    return (
                      <Link
                        key={category.id}
                        to={categoryPath}
                        className={`shrink-0 whitespace-nowrap px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                          isActive
                            ? "text-primary bg-primary/10"
                            : "text-foreground/80 hover:text-primary hover:bg-primary/10"
                        }`}
                      >
                        {formatCategoryName(category.name)}
                      </Link>
                    );
                  })}
                </nav>
                {canScrollCatsRight && (
                  <button
                    type="button"
                    onClick={() => scrollCategories("right")}
                    aria-label="Kategorileri sağa kaydır"
                    className="shrink-0 ml-1 w-6 h-6 rounded-full bg-card border border-border hover:border-primary/50 text-foreground flex items-center justify-center shadow-2xs transition-colors"
                  >
                    <ChevronRight size={13} />
                  </button>
                )}
              </div>
            </>
          )}

          {extraShopLinks.length > 0 && (
            <div className="hidden xl:flex items-center gap-3 shrink-0 pl-2.5 border-l border-border/80">
              {extraShopLinks.map((link) => {
                const isActive = pathMatches(location.pathname, link.href);
                return (
                  <Link
                    key={`${link.href}-${link.label}`}
                    to={link.href}
                    className={`text-xs font-semibold whitespace-nowrap transition-colors ${
                      isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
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
    </header>

    <CartSidebar
      open={isCartOpen}
      onClose={() => setCartOpen(false)}
    />

    <WishlistSidebar
      open={isWishlistOpen}
      onClose={() => setIsWishlistOpen(false)}
    />

    <MobileBottomNav
      cartCount={cartCount}
      isAuthenticated={isAuthenticated}
      onOpenCart={() => setCartOpen(true)}
    />
    </>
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
