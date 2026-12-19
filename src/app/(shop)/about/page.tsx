import type { Metadata } from "next";
import Image from "next/image";
import { WhatsAppIcon } from "@/components/icons";
import { ContactDetails } from "@/components/shop/contact-details";
import { GarmentGallery } from "@/components/shop/garment-gallery";
import { StatCards } from "@/components/shop/stat-cards";
import { whatsappLink } from "@/lib/whatsapp";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "About Us" };

export default async function AboutPage() {
  const settings = await getSettings();
  const chat = whatsappLink(settings.whatsappNumber);
  const pictures = settings.garmentImages.filter(Boolean);
  const values = settings.aboutValues.filter((value) => value.title);
  const stats = [
    { number: settings.aboutYears, label: `${settings.aboutYears === 1 ? "Year" : "Years"} of experience` },
    ...settings.aboutStats,
  ].filter((stat) => stat.number > 0 && stat.label);
  return (
    <div className="wrap py-10">
      <div className="max-w-5xl">
        <h1 className="section-title mb-5">About {settings.shopName}</h1>
        <p className="max-w-3xl text-lg leading-relaxed whitespace-pre-line">{settings.aboutText}</p>
        {stats.length > 0 && (
          <div className="mt-8">
            <StatCards stats={stats} />
          </div>
        )}
        {settings.aboutWork && (
          <>
            <h2 className="mt-10 mb-4 text-lg font-bold uppercase">What We Do</h2>
            <p className="max-w-3xl leading-relaxed whitespace-pre-line">{settings.aboutWork}</p>
          </>
        )}
        {values.length > 0 && (
          <>
            <h2 className="mt-10 mb-4 text-lg font-bold uppercase">What We Stand For</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {values.map((value, index) => (
                <li key={index} className="border border-black/15 border-t-4 border-t-black bg-white p-5">
                  {value.icon && <Image src={value.icon} alt="" width={48} height={48} className="mb-3" />}
                  <h3 className="font-bold uppercase">{value.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-black/70">{value.text}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        {pictures.length > 0 && (
          <>
            <h2 className="mt-10 mb-4 text-lg font-bold uppercase">Our Garments</h2>
            <GarmentGallery images={pictures} name={settings.shopName} />
          </>
        )}
        <h2 className="mt-10 mb-4 text-lg font-bold uppercase">Contact</h2>
        <ContactDetails settings={settings} className="sm:grid-cols-2" />
        {chat && (
          <a
            href={chat}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 flex w-full items-center justify-center gap-2 transition-opacity hover:opacity-85 sm:inline-flex sm:w-auto bg-[#25d366] px-6 py-3 text-sm font-bold text-black uppercase"
          >
            <WhatsAppIcon className="size-5" /> Message us on WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
