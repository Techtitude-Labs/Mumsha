import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/icons";
import { GarmentGallery } from "@/components/shop/garment-gallery";
import { whatsappLink } from "@/lib/whatsapp";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "About Us" };

export default async function AboutPage() {
  const settings = await getSettings();
  const chat = whatsappLink(settings.whatsappNumber);
  const pictures = settings.garmentImages.filter(Boolean);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="section-title mb-5">About {settings.shopName}</h1>
      <p className="max-w-2xl leading-relaxed whitespace-pre-line">{settings.aboutText}</p>
      {pictures.length > 0 && (
        <>
          <h2 className="mt-10 mb-4 text-lg font-bold uppercase">Our Garments</h2>
          <GarmentGallery images={pictures} name={settings.shopName} />
        </>
      )}
      <h2 className="mt-10 mb-2 text-lg font-bold uppercase">Contact</h2>
      <ul className="space-y-1 text-sm">
        {settings.address && <li>Office: {settings.address}</li>}
        {settings.factoryAddress && <li>Factory: {settings.factoryAddress}</li>}
        {settings.phone && <li>Phone: {settings.phone}</li>}
        {settings.email && <li>Email: {settings.email}</li>}
        {!settings.address && !settings.factoryAddress && !settings.phone && !settings.email && !chat && <li>Contact details coming soon.</li>}
      </ul>
      {chat && (
        <a
          href={chat}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 bg-[#25d366] px-6 py-3 text-sm font-bold text-black uppercase"
        >
          <WhatsAppIcon className="size-5" /> Message us on WhatsApp
        </a>
      )}
    </div>
  );
}
