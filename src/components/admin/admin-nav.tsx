"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/shop/logo";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { api } from "./client";

type Counts = { newRequests: number; pendingReviews: number };

/** Menu icons are PNG shapes in /public/admin-icons, drawn as a mask so they take the text colour. */
function NavIcon({ name, size = 18 }: { name: string; size?: number }) {
  const url = `url(/admin-icons/${name}.png)`;
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 bg-current"
      style={{ width: size, height: size, maskImage: url, WebkitMaskImage: url, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" }}
    />
  );
}

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/products", label: "Products", icon: "products" },
  { href: "/admin/home-products", label: "Home Page Products", icon: "home-products" },
  { href: "/admin/categories", label: "Categories", icon: "categories" },
  { href: "/admin/reviews", label: "Customer Reviews", icon: "reviews", count: "pendingReviews" },
  { href: "/admin/banners", label: "Banners & Promotions", icon: "banners" },
  { href: "/admin/logos", label: "Leagues & Companies", icon: "logos" },
  { href: "/admin/bulk-requests", label: "Bulk Order Requests", icon: "bulk-requests", count: "newRequests" },
  { href: "/admin/bulk-pricing", label: "Bulk Pricing", icon: "bulk-pricing" },
  { href: "/admin/storage", label: "Storage", icon: "storage" },
  { href: "/admin/settings", label: "Website Settings", icon: "settings" },
  { href: "/admin/profile", label: "Admin Profile", icon: "profile" },
] as const;

const item = "flex w-full items-center gap-2.5 px-3 py-2.5 text-sm font-medium";

/** Counts refresh while the dashboard is open, and a new bulk request raises a notice. */
function useCounts(initial: Counts) {
  const router = useRouter();
  const [counts, setCounts] = useState(initial);
  const [server, setServer] = useState(initial);
  const last = useRef(initial);

  // Fresh figures from the server (after a change on screen) replace the polled ones.
  if (server.newRequests !== initial.newRequests || server.pendingReviews !== initial.pendingReviews) {
    setServer(initial);
    setCounts(initial);
  }

  useEffect(() => {
    last.current = server;
  }, [server]);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const next = await api<Counts>("/api/admin/notifications", "GET");
        if (next.newRequests > last.current.newRequests) {
          toast.info("A new bulk order request has arrived", {
            action: { label: "View", onClick: () => router.push("/admin/bulk-requests") },
          });
        }
        last.current = next;
        setCounts(next);
      } catch {
        // Offline or signed out; try again next time.
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [router]);

  return counts;
}

function Links({ shopName, logoUrl, counts, onNavigate, signOut }: { shopName: string; logoUrl: string; counts: Counts; onNavigate?: () => void; signOut: () => void }) {
  const pathname = usePathname();
  return (
    <>
      <Link href="/admin" onClick={onNavigate} className="flex flex-col items-center gap-1 border-b border-white/15 px-4 py-4">
        {/* The logo art is white on black; blending drops the black box. */}
        <Logo shopName={shopName} logoUrl={logoUrl} className="h-16 max-w-full mix-blend-lighten" />
        <span className="text-xs font-semibold tracking-widest text-white/70 uppercase">Admin</span>
      </Link>
      <nav aria-label="Admin" className="flex flex-1 flex-col overflow-y-auto p-2" onClick={onNavigate}>
        {LINKS.map((link) => {
          const { href, label, icon } = link;
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
          const count = "count" in link ? counts[link.count] : 0;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(item, active ? "bg-white text-black" : "hover:bg-white/10")}>
              <NavIcon name={icon} /> {label}
              {count > 0 && <span className="ml-auto min-w-5 bg-brand px-1.5 text-center text-xs font-bold text-white">{count}</span>}
            </Link>
          );
        })}
        <Link href="/" target="_blank" rel="noopener noreferrer" className={cn(item, "mt-auto hover:bg-white/10")}>
          <NavIcon name="view-shop" /> View shop
        </Link>
        <button type="button" onClick={signOut} className={cn(item, "hover:bg-white/10")}>
          <NavIcon name="logout" /> Logout
        </button>
      </nav>
    </>
  );
}

export function AdminShell({
  shopName,
  logoUrl,
  email,
  name,
  counts: initial,
  children,
}: {
  shopName: string;
  logoUrl: string;
  email: string;
  name: string;
  counts: Counts;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const counts = useCounts(initial);
  const waiting = counts.newRequests + counts.pendingReviews;

  async function signOut() {
    await api("/api/auth/logout", "POST").catch(() => {});
    window.location.assign("/admin/login");
  }

  return (
    <div className="flex-1 bg-muted/60 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden bg-black text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col print:hidden">
        <Links shopName={shopName} logoUrl={logoUrl} counts={counts} signOut={signOut} />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-white px-3 sm:px-6 print:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger aria-label="Open menu" className="p-2 lg:hidden">
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 gap-0 border-0 bg-black p-0 text-white">
              <SheetTitle className="sr-only">Admin menu</SheetTitle>
              <Links shopName={shopName} logoUrl={logoUrl} counts={counts} signOut={signOut} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="truncate text-sm font-bold uppercase lg:hidden">{shopName}</span>
          <Link
            href={counts.newRequests > 0 || counts.pendingReviews === 0 ? "/admin/bulk-requests" : "/admin/reviews?status=pending"}
            aria-label={`${counts.newRequests} new bulk requests, ${counts.pendingReviews} reviews to approve`}
            className="relative ml-auto p-2"
          >
            <NavIcon name="notifications" size={20} />
            {waiting > 0 && <span className="absolute top-0 right-0 min-w-4 bg-brand px-1 text-center text-[10px] font-bold text-white">{waiting}</span>}
          </Link>
          <Link href="/admin/profile" className="flex items-center gap-2 border-l pl-3 text-sm">
            <span aria-hidden="true" className="flex size-8 items-center justify-center bg-black font-bold text-white uppercase">
              {(name || email).charAt(0)}
            </span>
            <span className="hidden max-w-48 truncate leading-tight sm:block">
              <span className="block font-semibold">{name || "Administrator"}</span>
              <span className="block text-xs text-muted-foreground">{email}</span>
            </span>
          </Link>
        </header>
        <main className="min-w-0 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
