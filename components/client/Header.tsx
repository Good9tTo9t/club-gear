"use client";

import { Button } from "@/components/client/ui/button";
import { useSession } from "@/lib/session";
import { LogOut, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

function SearchForm() {
  const router = useRouter();
  const params = useSearchParams();
  const current = params.get("q") ?? "";
  const [query, setQuery] = useState(current);

  useEffect(() => setQuery(current), [current]);

  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        const next = new URLSearchParams(params);
        next.delete("id");
        if (query.trim()) next.set("q", query.trim());
        else next.delete("q");
        router.push(`/?${next}`);
      }}
    >
      <input
        type="search"
        placeholder="Search equipment..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
        aria-label="Search equipment"
      />
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
    </form>
  );
}

export default function Header() {
  const { user, loading, signOut } = useSession();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => setIsMobileOpen(false), [pathname]);

  const navItems = [
    { href: "/", label: "Equipment" },
    { href: "/my-requests/", label: "My requests" },
    { href: "/report/", label: "Report a problem" },
  ];

  const links = (mobile: boolean) => (
    <>
      {navItems.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${mobile ? "px-3 py-2.5" : "px-3 py-2"} ${
              active ? "bg-orange-100 text-gray-900" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            }`}
          >
            {label}
          </Link>
        );
      })}
      {user?.role === "officer" && (
        // The admin site has its own root layout, so this is a full page load.
        <a
          href="/admin/"
          className={`rounded-lg text-sm font-medium whitespace-nowrap text-gray-700 hover:bg-gray-100 ${mobile ? "px-3 py-2.5" : "px-3 py-2"}`}
        >
          Officer site
        </a>
      )}
    </>
  );

  const account = user ? (
    <>
      <span className="text-sm text-gray-700 max-w-32 truncate" title={user.name}>
        {user.name}
      </span>
      <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out" title="Sign out">
        <LogOut />
      </Button>
    </>
  ) : (
    <>
      <Button variant="ghost" size="sm" className="text-sm" asChild>
        <Link href="/login/">Sign in</Link>
      </Button>
      <Button size="sm" className="text-sm" asChild>
        <Link href="/register/">Sign up</Link>
      </Button>
    </>
  );

  return (
    <header
      className={`sticky top-0 z-50 border-b border-gray-200 transition-all duration-300 ${
        isScrolled ? "bg-white/95 backdrop-blur-xl shadow-lg" : "bg-white/80 backdrop-blur-md shadow-sm"
      }`}
    >
      <div className="container mx-auto px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              className="text-2xl tracking-tight text-gray-900 hover:text-gray-700 transition-colors"
              href="/"
              aria-label="ClubGear home"
            >
              CLUB<span className="text-primary">GEAR</span>
            </Link>
            <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
              {links(false)}
            </nav>
          </div>

          <div className="hidden lg:block flex-1 max-w-xs">
            <SearchForm />
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 min-h-9">{!loading && account}</div>
            <button
              onClick={() => setIsMobileOpen((open) => !open)}
              className="lg:hidden p-2 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileOpen}
            >
              {isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {isMobileOpen && (
          <div className="lg:hidden mt-4 space-y-3">
            <SearchForm />
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {links(true)}
            </nav>
            <div className="flex sm:hidden items-center gap-2 border-t border-gray-200 pt-3">
              {account}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
