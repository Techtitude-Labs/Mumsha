import type { SVGProps } from "react";

// Lucide no longer ships brand logos, so these few are drawn here.

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.3" />
      <circle cx="17.4" cy="6.6" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12Z" />
    </svg>
  );
}

export function TikTokIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M16.6 2h-3.2v13.4a2.8 2.8 0 1 1-2-2.7V9.4a6 6 0 1 0 5.2 6V8.6a7.4 7.4 0 0 0 4.4 1.4V6.8a4.4 4.4 0 0 1-4.4-4.4V2Z" />
    </svg>
  );
}

// The shop's own WhatsApp artwork, used as a mask so it takes the surrounding text colour.
export function WhatsAppIcon({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 bg-current [mask:url(/logos/whatsapp.png)_center/contain_no-repeat] ${className}`} />;
}

// Footer contact artwork, masked the same way. The class names are written out so Tailwind can find them.
const maskIcon = (mask: string) =>
  function MaskIcon({ className = "" }: { className?: string }) {
    return <span aria-hidden="true" className={`inline-block shrink-0 bg-current ${mask} ${className}`} />;
  };

export const MailIcon = maskIcon("[mask:url(/logos/mail.png)_center/contain_no-repeat]");
export const LocationIcon = maskIcon("[mask:url(/logos/location.png)_center/contain_no-repeat]");
export const PhoneIcon = maskIcon("[mask:url(/logos/phone.png)_center/contain_no-repeat]");
