import Image from "next/image";
import Link from "next/link";
import { FacebookIcon, InstagramIcon, LocationIcon, MailIcon, PhoneIcon, TikTokIcon } from "@/components/icons";
import type { Settings } from "@/lib/settings";
import { Logo } from "./logo";

const LINKS = [
  { href: "/shop?sort=newest", label: "New In" },
  { href: "/shop?category=custom-jerseys", label: "Custom Jerseys" },
  { href: "/shop?category=custom-polo-t-shirts", label: "Polo T-Shirts" },
  { href: "/shop?category=jersey-sets", label: "Jersey Sets" },
  { href: "/delivery-info", label: "Delivery Info" },
  { href: "/privacy", label: "Privacy Policy" },
];

export function SiteFooter({ settings }: { settings: Settings }) {
  const socials = [
    { href: settings.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: settings.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { href: settings.tiktokUrl, label: "TikTok", Icon: TikTokIcon },
  ].filter((s) => s.href);

  const links = [{ href: "/about", label: "About Us" }, { href: "/contact", label: "Contact Us" }, ...LINKS];

  const phones = settings.phone ? settings.phone.split("/").map((number) => number.trim()) : [];
  const contacts = [
    { title: "Office", Icon: LocationIcon, content: settings.address },
    { title: "Factory", Icon: LocationIcon, content: settings.factoryAddress },
    {
      title: "Call Us",
      Icon: PhoneIcon,
      content: phones.length > 0 && phones.map((number) => (
        <a key={number} href={`tel:${number.replace(/\s/g, "")}`} className="block hover:text-white">{number}</a>
      )),
    },
    {
      title: "Email",
      Icon: MailIcon,
      content: settings.email && <a href={`mailto:${settings.email}`} className="break-all hover:text-white">{settings.email}</a>,
    },
  ].filter((c) => c.content);

  return (
    <footer className="bg-black text-white">
      <div className="wrap flex flex-col items-center gap-6 pt-12 pb-10 text-center">
        <Link href="/" aria-label={`${settings.shopName} home`}>
          <Logo shopName={settings.shopName} logoUrl={settings.logoUrl} className="h-24 sm:h-28" />
        </Link>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm font-semibold uppercase">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="underline-offset-8 hover:underline">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        {socials.length > 0 && (
          <ul className="flex gap-3">
            {socials.map(({ href, label, Icon }) => (
              <li key={label}>
                <a href={href!} target="_blank" rel="noopener noreferrer" aria-label={label} className="flex size-10 items-center justify-center rounded-md border border-white/30 transition-colors hover:bg-white hover:text-black">
                  <Icon className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      {contacts.length > 0 && (
        <div className="wrap">
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-8 border-t border-white/20 py-8 text-center">
            {contacts.map(({ title, Icon, content }) => (
              <li key={title} className="flex grow basis-56 flex-col items-center gap-2 sm:basis-[40%] lg:basis-56">
                <span className="flex size-11 items-center justify-center rounded-full bg-white/10">
                  <Icon className="size-6" />
                </span>
                <h2 className="text-xs font-bold tracking-[0.2em] uppercase">{title}</h2>
                <div className="text-sm text-white/70">{content}</div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div id="footer-bottom" className="wrap">
        <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-white/20 py-4 text-center text-xs text-white/60 sm:flex-row">
          <p>
            Copyright © {new Date().getFullYear()} <Link href="/" className="text-sm font-bold text-white">{settings.shopName}</Link>. All Rights Reserved.
          </p>
          <p className="flex items-center gap-2">
            Designed and developed by
            <a href="http://techtitudelabs.com/" target="_blank" rel="noopener noreferrer">
              <Image src="/logos/techtitude-labs.png" alt="TechTitude Labs" width={800} height={275} className="h-8 w-auto" />
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
