import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, LogOut, Menu, Phone, X } from "lucide-react";
import { motion } from "motion/react";
import { useAuth } from "../../contexts/AuthContext";
import { useSettings } from "../../contexts/SettingsContext";
import { Magnetic } from "../motion/Magnetic";
import { ModeToggle } from "../ui/ModeToggle";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/listings", label: "Listings" },
  { to: "/explore", label: "Explore" },
  { to: "/sell", label: "Sell Property" },
  { to: "/services", label: "Services" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const { settings } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = location.pathname === "/";
  // On the home page the bar floats transparent over the hero photograph until the page scrolls.
  const overHero = isHome && !scrolled && !mobileOpen;

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email ||
    "";
  const initial = displayName.charAt(0).toUpperCase();

  const handleSignOut = async () => {
    setMobileOpen(false);
    try {
      await signOut();
    } finally {
      navigate("/", { replace: true });
    }
  };

  const phoneHref = `tel:${(settings.phone ?? "+919811000000").replace(/\s+/g, "")}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`${isHome ? "fixed inset-x-0" : "sticky"} top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300 ${
          overHero
            ? "border-b border-transparent bg-transparent"
            : "apple-glass-nav"
        } ${scrolled ? "shadow-[0_10px_30px_-20px_rgb(var(--accent)/0.4)]" : ""}`}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between px-4 transition-[height] duration-300 sm:px-6 lg:px-8 ${
            scrolled ? "h-[60px]" : "h-[72px]"
          }`}
        >
          <Link
            to="/"
            className="apple-press group flex min-h-[44px] items-center gap-3"
            aria-label="MoneyEstate home"
          >
            <img
              src="/logo.png"
              alt=""
              className="h-10 w-10 rounded-xl object-contain"
            />
            <div className="flex flex-col">
              <span
                className={`text-lg font-bold leading-tight tracking-tight transition-colors duration-300 ${
                  overHero ? "text-white" : "text-ink"
                }`}
              >
                {settings.business_name ?? "MoneyEstate"}
              </span>
              <span
                className={`text-[11px] font-medium leading-tight transition-colors duration-300 ${
                  overHero ? "text-white/75" : "text-muted"
                }`}
              >
                Gurugram Advisory
              </span>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-0.5 md:flex lg:gap-1"
            aria-label="Primary"
          >
            {NAV_LINKS.map((item) => {
              const active = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`relative inline-flex min-h-[40px] items-center whitespace-nowrap rounded-xl px-2.5 text-sm transition-colors duration-150 lg:px-3.5 ${
                    overHero
                      ? active
                        ? "font-semibold text-white"
                        : "font-medium text-white/80 hover:text-white"
                      : active
                        ? "font-semibold text-accent"
                        : "font-medium text-muted hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className={`absolute inset-0 -z-10 rounded-xl ${overHero ? "bg-white/15" : "bg-soft"}`}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )}
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <ModeToggle overHero={overHero} />
            <div className="hidden items-center gap-1 sm:flex">
              {user ? (
                <>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className={`inline-flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                        overHero
                          ? "text-white/85 hover:text-white"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      Dashboard
                    </Link>
                  )}
                  <span
                    title={displayName}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                      overHero ? "bg-surface text-ink" : "bg-accent text-white"
                    }`}
                  >
                    {initial}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    aria-label="Log out"
                    className={`apple-press inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                      overHero
                        ? "text-white/85 hover:text-white"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className={`inline-flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                      overHero
                        ? "text-white hover:text-white/80"
                        : "text-ink hover:text-accent"
                    }`}
                  >
                    Log in
                  </Link>
                  <Magnetic strength={0.18}>
                    <Link
                      to="/signup"
                      className={`apple-press inline-flex min-h-[44px] items-center rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
                        overHero
                          ? "bg-surface text-ink hover:bg-surface/90"
                          : "bg-accent text-white hover:bg-accent-hover"
                      }`}
                    >
                      Sign up
                    </Link>
                  </Magnetic>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={
                mobileOpen ? "Close navigation menu" : "Open navigation menu"
              }
              className={`apple-press inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors md:hidden ${
                overHero
                  ? "border-white/40 bg-transparent text-white"
                  : "border-line bg-surface text-ink hover:border-accent"
              }`}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Rendered outside <header>: its backdrop-filter would otherwise trap this fixed drawer inside the 72px bar. */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className={`sheet-in fixed inset-x-0 bottom-0 z-[39] flex flex-col overflow-y-auto border-t border-line bg-surface px-4 pb-8 pt-4 md:hidden ${
            scrolled ? "top-[60px]" : "top-[72px]"
          }`}
        >
          <div className="flex flex-col divide-y divide-line">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-[56px] items-center justify-between px-2 text-lg font-semibold transition-colors ${
                    isActive ? "text-accent" : "text-ink"
                  }`
                }
              >
                {item.label}
                <ChevronRight className="h-4 w-4 text-muted" />
              </NavLink>
            ))}
          </div>
          {user ? (
            <div className="mt-6 space-y-3">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="btn btn--secondary min-h-[48px] w-full"
                >
                  Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="btn btn--primary min-h-[48px] w-full"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Link to="/login" className="btn btn--secondary min-h-[48px]">
                Log in
              </Link>
              <Link to="/signup" className="btn btn--primary min-h-[48px]">
                Sign up
              </Link>
            </div>
          )}
          <a
            href={phoneHref}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-muted transition-colors hover:text-ink"
          >
            <Phone className="h-4 w-4" />
            Call {settings.phone ?? "+91 98110 00000"}
          </a>
        </nav>
      )}
    </>
  );
}
