import { useState, useEffect, FormEvent } from "react";
import { cn } from "@/lib/utils";
import { Menu, X, Search, Heart, ShoppingCart, User, Bell, LogOut, ChevronRight } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { NotificationBell } from "./NotificationBell";
import PetPlayLane from "./PetPlayLane";
import { clearRoleSession, isRoleSessionActive } from "@/lib/session";

export const BRAND_LOGO = "/brand/logo.webp";

/* Main category navigation (mirrors the ILovePets category bar, mapped to app routes) */
const NAV_LINKS: { label: string; to: string; match?: string[]; pill?: boolean }[] = [
  { label: "PET CONTEST", to: "/pet-contest", match: ["/pet-contest"], pill: true },
  { label: "Shop All", to: "/store", match: ["/store", "/product"] },
  { label: "Adoption", to: "/adoption-marketplace" },
  { label: "Breeding Match", to: "/breeding-match", match: ["/breeding-match", "/createpetprofile"] },
  { label: "Blogs", to: "/blogs", match: ["/blogs", "/guides", "/breeds", "/articles", "/category"] },
  { label: "Veterinarians", to: "/vets", match: ["/vets", "/vetbooking", "/book"] },
  { label: "Grooming", to: "/grooming-vet" },
  { label: "Appointments", to: "/my-appointments" },
  { label: "My Orders", to: "/myorders" },
  { label: "AI Pet Assistant", to: "/chat" },
  { label: "Contact", to: "/contact" },
];

const UTILITY_LINKS = [
  { label: "Help", to: "/contact" },
  { label: "Order Tracking", to: "/myorders" },
  { label: "Sell on ILovePets", to: "/contact" },
  { label: "Veterinary Care", to: "/vets" },
];

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<{ _id?: string; firstName: string } | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [query, setQuery] = useState("");

  // Load user (respecting session expiry)
  useEffect(() => {
    try {
      if (!isRoleSessionActive("user")) {
        setUser(null);
        return;
      }
      const stored = localStorage.getItem("osc_user") || localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        setUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to parse user data:", e);
    }
  }, [location.pathname]);

  // Sync cart count
  useEffect(() => {
    const updateCartCount = () => {
      try {
        const saved = localStorage.getItem("cart");
        const parsed = saved ? JSON.parse(saved) : [];
        setCartCount(
          Array.isArray(parsed) ? parsed.reduce((sum: number, item: { qty?: number }) => sum + (item.qty || 1), 0) : 0
        );
      } catch {
        setCartCount(0);
      }
    };
    updateCartCount();
    window.addEventListener("storage", updateCartCount);
    window.addEventListener("cartUpdated", updateCartCount);
    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cartUpdated", updateCartCount);
    };
  }, []);

  // Close the mobile drawer on navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    clearRoleSession("user");
    window.location.href = "/login";
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/guides?q=${encodeURIComponent(q)}` : "/guides");
  };

  const isActive = (link: (typeof NAV_LINKS)[number]) =>
    link.label !== "Deals" &&
    (link.match || [link.to]).some((p) => location.pathname === p || location.pathname.startsWith(p + "/"));

  const searchBox = (
    <form
      role="search"
      onSubmit={handleSearch}
      className="flex h-full flex-1 overflow-hidden rounded-[7px] border border-[#9ea1a4] bg-white focus-within:outline focus-within:outline-2 focus-within:outline-[#555]"
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search dog breeds, cat breeds, stories & guides"
        aria-label="Search guides and breeds"
        className="w-full min-w-0 border-0 bg-transparent px-3.5 text-[15px] outline-none placeholder:text-gray-500"
      />
      <button type="submit" aria-label="Search" className="flex items-center bg-brand-600 px-4 text-white hover:bg-brand-700">
        <Search size={20} strokeWidth={2.4} />
      </button>
    </form>
  );

  return (
    <>
      <header className="fixed left-0 right-0 top-0 z-50 w-full bg-white shadow-[0_1px_0_#e8e8e8]">
        <div className="mx-auto max-w-[1680px]">
          {/* Utility bar */}
          <div className="hidden h-[30px] items-center justify-end bg-utility px-[3.5%] text-xs font-semibold text-ink md:flex">
            {/* Playful lane: a puppy chasing a ball, with a cat watching */}
            <PetPlayLane />
            {UTILITY_LINKS.map((l) => (
              <Link key={l.label} to={l.to} className="border-r border-[#c6cacc] px-3 hover:underline">
                {l.label}
              </Link>
            ))}
            <span className="pl-3.5">🇺🇸 USD</span>
          </div>

          {/* Mast: logo · search · account */}
          <div className="flex h-14 items-center gap-3 border-b border-line px-3 md:h-[76px] md:gap-[2.5%] md:px-[2.4%]">
            <button
              className="-ml-1 p-1 text-ink md:hidden"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            <Link to="/" className="mr-auto block w-[128px] shrink-0 md:mr-0 md:w-[19%] md:max-w-[260px]" aria-label="I Love Pets home">
              <img src={BRAND_LOGO} alt="I Love Pets" className="h-auto max-h-[60px] w-full object-contain" />
            </Link>

            <div className="hidden h-[46px] flex-1 md:flex">{searchBox}</div>

            {/* Actions: account · notifications · wishlist · cart (one evenly spaced group) */}
            <div className="flex shrink-0 items-center gap-0.5 text-ink lg:gap-1.5">
              {user ? (
                <div className="hidden items-center md:flex">
                  <Link to="/userprofile" className="flex items-center gap-2 rounded-md px-2.5 py-1.5 font-semibold transition hover:bg-canvas hover:no-underline">
                    <User className="h-[26px] w-[26px]" strokeWidth={2.2} />
                    <span className="hidden text-[15px] leading-[1.1] lg:block">
                      <small className="block text-[12px] font-medium text-[#6b6b6b]">Hi, {user.firstName}</small>
                      My Account
                    </span>
                  </Link>
                  <button onClick={handleLogout} className="rounded-md p-1.5 text-[#6b6b6b] transition hover:bg-canvas hover:text-brand-600" title="Log out" aria-label="Log out">
                    <LogOut size={18} />
                  </button>
                </div>
              ) : (
                <Link to="/login" className="hidden items-center gap-2 rounded-md px-2.5 py-1.5 font-semibold transition hover:bg-canvas hover:no-underline md:flex">
                  <User className="h-[26px] w-[26px]" strokeWidth={2.2} />
                  <span className="hidden text-[15px] leading-[1.1] lg:block">
                    <small className="block text-[12px] font-medium text-[#6b6b6b]">Account</small>
                    Sign In
                  </span>
                </Link>
              )}

              {user && (
                <div className="flex items-center rounded-md transition hover:bg-canvas [&_button]:text-ink">
                  <NotificationBell />
                </div>
              )}

              <Link to="/userprofile" className="hidden items-center gap-2 rounded-md px-2.5 py-2 text-[15px] font-semibold transition hover:bg-canvas hover:no-underline md:flex" aria-label="Wishlist">
                <Heart className="h-[26px] w-[26px]" strokeWidth={2.2} />
                <span className="hidden xl:inline">Wishlist</span>
              </Link>

              <Link to="/cart" className="flex items-center gap-2 rounded-md px-2 py-2 text-[15px] font-semibold transition hover:bg-canvas hover:no-underline md:px-2.5" aria-label={`Cart, ${cartCount} items`}>
                <span className="relative">
                  <ShoppingCart className="h-6 w-6 md:h-[26px] md:w-[26px]" strokeWidth={2.2} />
                  {cartCount > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </span>
                <span className="hidden md:inline">Cart</span>
              </Link>
            </div>
          </div>

          {/* Mobile search row */}
          <div className="h-12 border-b border-line px-3 py-1.5 md:hidden">{searchBox}</div>

          {/* Category nav */}
          <nav
            aria-label="Main"
            className="no-scrollbar flex h-11 items-center gap-3.5 overflow-x-auto whitespace-nowrap px-3 text-[13px] font-bold sm:gap-4 md:px-[2.4%] lg:gap-5 lg:text-[14px] xl:justify-between xl:text-[15px]"
          >
            {NAV_LINKS.map((l) => (
              <Link
                key={l.label}
                to={l.to}
                className={cn(
                  "shrink-0",
                  l.pill
                    ? "rounded-md bg-[#D91E2A] px-3 py-1.5 text-white shadow-sm transition hover:bg-[#b81722] hover:text-white hover:no-underline"
                    : "relative py-2.5 hover:text-brand-600 hover:no-underline",
                  !l.pill &&
                    isActive(l) &&
                    "text-brand-600 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-brand-600"
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div className="absolute left-0 right-0 top-full max-h-[75vh] overflow-y-auto border-b border-line bg-white px-5 py-4 shadow-lg md:hidden">
            {user ? (
              <div className="mb-3 flex items-center justify-between rounded-[7px] bg-canvas px-4 py-3">
                <Link to="/userprofile" className="flex items-center gap-2 font-bold">
                  <User size={20} /> Hi, {user.firstName}
                </Link>
                <button onClick={handleLogout} className="text-xs font-bold uppercase text-brand-600">
                  Log out
                </button>
              </div>
            ) : (
              <Link to="/login" className="ilp-btn mb-3 w-full">
                Sign In / Create Account
              </Link>
            )}
            {[
              ...NAV_LINKS.filter((l) => l.label !== "Deals"),
              { label: "Notifications", to: "/notifications" },
              { label: "Wishlist & Profile", to: "/userprofile" },
              { label: "Cart", to: "/cart" },
            ].map((l) => (
              <Link
                key={l.label}
                to={l.to}
                className="flex items-center justify-between border-b border-line py-3 text-[15px] font-semibold last:border-0"
              >
                <span className="flex items-center gap-2">
                  {l.label === "Notifications" && <Bell size={16} />}
                  {l.label}
                </span>
                <ChevronRight size={16} className="text-gray-400" />
              </Link>
            ))}
          </div>
        )}
      </header>
      {/* Pages pad their content by 7rem (pt-28) for the header. The header is 148px (mobile) / 150px (desktop),
          so this spacer covers the extra height and leaves a ~26px breathing gap above page content. */}
      <div aria-hidden className="h-16 shrink-0 md:h-[62px]" />
    </>
  );
};

export default Header;
