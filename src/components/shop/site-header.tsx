"use client";

import { ChevronDown, Heart, Menu, Search, Shirt, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useRef } from "react";
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { withContactLink, type MenuItem } from "@/lib/menu";
import { cn } from "@/lib/utils";
import { usesLightHeader } from "./header-theme";
import { Logo } from "./logo";
import { useSaved } from "./saved-store";

export type Social = { name: "instagram" | "facebook" | "tiktok" | "whatsapp"; href: string };

const SOCIAL_ICONS = { instagram: InstagramIcon, facebook: FacebookIcon, tiktok: TikTokIcon, whatsapp: WhatsAppIcon };

const badge = "absolute top-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold";

export function SiteHeader({ shopName, logoUrl, socials, menu, currency }: { shopName: string; logoUrl: string; socials: Social[]; menu: MenuItem[]; currency: string }) {
  const router = useRouter();
  const items = withContactLink(menu);
  const light = usesLightHeader(usePathname());
  const savedCount = useSaved().length;
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Whether the open dropdown is being driven by the keyboard rather than the mouse.
  const keyboardMenu = useRef(false);

  const linkClass = cn(
    "whitespace-nowrap underline-offset-8 decoration-2 hover:underline",
    light ? "text-[13px] font-medium" : "text-[13px] font-medium uppercase tracking-wider",
  );

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    setSearchOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <>
      {light && (
        <div className="hidden border-b font-shop text-[11px] sm:block">
          <div className="mx-auto flex h-7 w-full max-w-7xl items-center justify-between px-6">
            <ul className="flex gap-4">
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/contact">Contact Us</Link></li>
              <li><Link href="/delivery-info">Delivery Info</Link></li>
              <li><Link href="/privacy">Privacy Policy</Link></li>
            </ul>
            <div className="flex items-center gap-3">
              {socials.length > 0 && (
                <>
                  <span>Follow us:</span>
                  {socials.map((social) => {
                    const Icon = SOCIAL_ICONS[social.name];
                    return (
                      <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.name}>
                        <Icon className="size-3.5" />
                      </a>
                    );
                  })}
                </>
              )}
              <span className="border-l pl-3">EN · {currency}</span>
            </div>
          </div>
        </div>
      )}

      <header className={cn("sticky top-0 z-40", light ? "border-b bg-white font-shop text-black" : "border-t border-white/15 bg-brand text-white")}>
        <div className={"wrap flex h-14 items-center gap-3"}>
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger className="-ml-1 p-2 lg:hidden" aria-label="Open menu">
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto border-0 bg-brand text-white">
              <SheetTitle className="px-5 pt-5 text-lg font-bold text-white uppercase">Menu</SheetTitle>
              <nav className="flex flex-col gap-1 px-5 pb-8">
                {[{ label: "Shop all", href: "/shop", children: [] }, ...items].map((item, i) => (
                  <MobileItem key={i} item={item} onNavigate={() => setMenuOpen(false)} />
                ))}
              </nav>
            </SheetContent>
          </Sheet>

          <Link href="/" className={cn("flex shrink-0 items-center gap-2", light && "lg:flex-1 lg:basis-0")} aria-label={`${shopName} home`}>
            {/* Without an uploaded logo the badge only repeats the name shown beside it. */}
            {light && !logoUrl ? (
              <Shirt className="size-8 fill-brand text-brand" strokeWidth={1.2} aria-hidden="true" />
            ) : (
              // The logo art is white on black, so the white header flips it to black on white.
              <Logo shopName={shopName} logoUrl={logoUrl} className={cn("h-10", light ? "invert" : "mix-blend-lighten")} />
            )}
            {light && !logoUrl && <span className="hidden max-w-40 text-[13px] leading-[1.05] font-extrabold uppercase min-[360px]:block">{shopName}</span>}
          </Link>

          <nav className={cn("hidden flex-1 items-center gap-6 lg:flex", light ? "lg:flex-none lg:justify-center" : "justify-center xl:gap-10")} aria-label="Main">
            {items.map((item, i) =>
              item.children.length === 0 ? (
                <Link key={i} href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              ) : (
                <DropdownMenu key={i}>
                  <DropdownMenuTrigger
                    className={cn(linkClass, "flex items-center gap-1 outline-offset-4")}
                    onKeyDown={() => (keyboardMenu.current = true)}
                    onPointerDown={() => (keyboardMenu.current = false)}
                  >
                    {item.label} <ChevronDown className="size-3.5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-60 rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-900 shadow-xl ring-1 ring-black/10"
                    onKeyDown={() => (keyboardMenu.current = true)}
                    // After mouse use, leave the trigger unfocused so no outline box appears on it.
                    onCloseAutoFocus={(e) => {
                      if (!keyboardMenu.current) e.preventDefault();
                    }}
                  >
                    {item.href && (
                      <DropdownMenuItem asChild className="cursor-pointer rounded px-3 py-2 text-[15px] font-bold text-neutral-900 focus:bg-brand focus:text-white">
                        <Link href={item.href}>All {item.label}</Link>
                      </DropdownMenuItem>
                    )}
                    {item.children.map((child, c) => (
                      <DropdownMenuItem key={c} asChild className="cursor-pointer rounded px-3 py-2 text-[15px] font-semibold text-neutral-900 focus:bg-brand focus:text-white">
                        <Link href={child.href}>{child.label}</Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ),
            )}
          </nav>

          <div className={cn("-mr-2 ml-auto flex items-center lg:ml-0", light && "lg:flex-1 lg:basis-0 lg:justify-end")}>
            <button type="button" className="p-2" aria-label={searchOpen ? "Close search" : "Search"} aria-expanded={searchOpen} onClick={() => setSearchOpen((open) => !open)}>
              {searchOpen ? <X className="size-5" /> : <Search className="size-5" />}
            </button>
            <Link href="/saved" className="relative p-2" aria-label={`Saved jerseys, ${savedCount}`}>
              <Heart className="size-5" />
              {savedCount > 0 && <span className={cn(badge, light ? "bg-brand text-white" : "bg-white text-brand")}>{savedCount}</span>}
            </Link>
          </div>
        </div>

        {searchOpen && (
          <div className="absolute inset-x-0 top-full border-b bg-white p-3 shadow-md">
            <form onSubmit={search} role="search" className="mx-auto flex max-w-2xl gap-2">
              <input
                name="q"
                type="search"
                autoFocus
                maxLength={80}
                placeholder="Search by team, country or jersey name"
                aria-label="Search jerseys"
                className="h-11 min-w-0 flex-1 border border-input px-3 text-sm text-foreground outline-brand"
              />
              <button type="submit" className={cn("px-5 text-sm font-semibold text-white uppercase", light ? "bg-black" : "bg-brand")}>
                Search
              </button>
            </form>
          </div>
        )}
      </header>
    </>
  );
}

function MobileItem({ item, onNavigate }: { item: MenuItem; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  const hasChildren = item.children.length > 0;

  return (
    <div className="border-b border-white/15 text-[13px] font-medium tracking-wider uppercase">
      <div className="flex items-center justify-between">
        {item.href ? (
          <Link href={item.href} className="block flex-1 py-3" onClick={onNavigate}>{item.label}</Link>
        ) : (
          <button type="button" className="flex-1 py-3 text-left opacity-70" onClick={() => setOpen((o) => !o)}>{item.label}</button>
        )}
        {hasChildren && (
          <button type="button" className="p-3 -mr-3" aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>
      {hasChildren && open && (
        <div className="pb-2">
          {item.children.map((child, c) => (
            <Link key={c} href={child.href} className="block py-2.5 pl-4 normal-case" onClick={onNavigate}>{child.label}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
