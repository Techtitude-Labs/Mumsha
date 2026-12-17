import { WhatsAppIcon } from "@/components/icons";
import { AnnouncementBar } from "@/components/shop/announcement-bar";
import { BackToTop } from "@/components/shop/back-to-top";
import { FloatLift } from "@/components/shop/float-lift";
import { CurrencyLabel } from "@/components/shop/currency-label";
import { WhatsAppNumberProvider } from "@/components/shop/enquiry-buttons";
import { SiteFooter } from "@/components/shop/site-footer";
import { Preloader } from "@/components/shop/preloader";
import { SiteHeader } from "@/components/shop/site-header";
import { defaultMenu } from "@/lib/menu";
import { whatsappLink } from "@/lib/whatsapp";
import { listCategories } from "@/server/categories";
import { getSettings } from "@/server/settings";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const [settings, categories] = await Promise.all([getSettings(), listCategories()]);
  const chat = whatsappLink(settings.whatsappNumber, `Hello ${settings.shopName}, I have a question.`);

  const socials = (
    [
      { name: "instagram", href: settings.instagramUrl },
      { name: "facebook", href: settings.facebookUrl },
      { name: "tiktok", href: settings.tiktokUrl },
      { name: "whatsapp", href: whatsappLink(settings.whatsappNumber) ?? "" },
    ] as const
  ).flatMap((s) => (s.href ? [{ name: s.name, href: s.href }] : []));

  return (
    <WhatsAppNumberProvider number={settings.whatsappNumber} tiers={settings.bulkPricing} fabrics={settings.fabrics}>
      <CurrencyLabel currency={settings.currency} />
      <Preloader />
      <AnnouncementBar text={settings.announcement} />
      <SiteHeader shopName={settings.shopName} logoUrl={settings.logoUrl} socials={socials} menu={settings.menu.length ? settings.menu : defaultMenu(categories, settings.leagues)} currency={settings.currency} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
      <FloatLift />
      <BackToTop />
      {chat && (
        <a
          href={chat}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          style={{ marginBottom: "var(--float-lift, 0px)" }}
          className="fixed right-4 bottom-4 z-30 flex size-12 items-center justify-center rounded-full text-white transition-transform hover:scale-110 sm:right-6 sm:bottom-6 sm:size-14 print:hidden"
        >
          {/* Two rings spread out from behind the button, one after the other. */}
          <span aria-hidden="true" className="whatsapp-ring" />
          <span aria-hidden="true" className="whatsapp-ring [animation-delay:1.2s]" />
          <span className="whatsapp-button relative flex size-full items-center justify-center rounded-full bg-[#25d366] shadow-xl">
            <WhatsAppIcon className="size-7 sm:size-8" />
          </span>
        </a>
      )}
    </WhatsAppNumberProvider>
  );
}
