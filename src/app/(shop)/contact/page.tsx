import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/icons";
import { ContactDetails } from "@/components/shop/contact-details";
import { ContactForm } from "@/components/shop/contact-form";
import { whatsappLink } from "@/lib/whatsapp";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Contact Us" };

export default async function ContactPage() {
  const settings = await getSettings();
  const chat = whatsappLink(settings.whatsappNumber);
  // Exact coordinates from the admin win over searching for the address.
  const { mapLatitude, mapLongitude, address } = settings;
  const place =
    mapLatitude && mapLongitude
      ? encodeURIComponent(`${mapLatitude},${mapLongitude}`)
      : address && encodeURIComponent(`${address}, Sri Lanka`);

  return (
    <div className="wrap py-10">
      <h1 className="section-title mb-2">Contact Us</h1>
      <p className="mb-6 max-w-2xl leading-relaxed">Tell us what you need and we will get back to you.</p>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-labelledby="contact-form" className="flex flex-col border border-black/15 bg-white p-4 text-black sm:p-6">
          <h2 id="contact-form" className="mb-4 text-lg font-bold uppercase">Send us a message</h2>
          <ContactForm />
        </section>
        <section aria-labelledby="contact-details" className="flex flex-col border border-black/15 bg-white p-4 text-black sm:p-6">
          <h2 id="contact-details" className="mb-4 text-lg font-bold uppercase">Our details</h2>
          <ContactDetails settings={settings} className="flex-1 auto-rows-fr sm:grid-cols-2 lg:grid-cols-1 [&>li]:items-center" />
          {chat && (
            <a href={chat} target="_blank" rel="noopener noreferrer" className="mt-3 flex w-full items-center justify-center gap-2 bg-[#25d366] px-6 py-3 text-sm font-bold text-black uppercase transition-opacity hover:opacity-85">
              <WhatsAppIcon className="size-5" /> Message us on WhatsApp
            </a>
          )}
        </section>
      </div>
      {place && (
        <section aria-labelledby="contact-map" className="mt-10">
          <h2 id="contact-map" className="mb-4 text-lg font-bold uppercase">Find us</h2>
          <iframe
            title={`Map showing ${address || "our location"}`}
            src={`https://www.google.com/maps?q=${place}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="h-72 w-full border border-black/15 sm:h-96"
          />
          <a href={`https://www.google.com/maps/search/?api=1&query=${place}`} target="_blank" rel="noopener noreferrer" className="mt-3 flex w-full items-center justify-center bg-black px-6 py-3 text-sm font-bold text-white uppercase transition-opacity hover:opacity-85 sm:inline-flex sm:w-auto">
            Open in Google Maps
          </a>
        </section>
      )}
    </div>
  );
}
