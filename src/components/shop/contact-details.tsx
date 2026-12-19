import { LocationIcon, MailIcon, PhoneIcon } from "@/components/icons";
import type { Settings } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** The shop's addresses, phone numbers and email as cards. */
export function ContactDetails({ settings, className }: { settings: Settings; className?: string }) {
  const phones = settings.phone ? settings.phone.split("/").map((number) => number.trim()) : [];
  const contacts = [
    { title: "Office", Icon: LocationIcon, content: settings.address },
    { title: "Factory", Icon: LocationIcon, content: settings.factoryAddress },
    {
      title: "Phone",
      Icon: PhoneIcon,
      content:
        phones.length > 0 &&
        phones.map((number) => (
          <a key={number} href={`tel:${number.replace(/\s/g, "")}`} className="block hover:underline">
            {number}
          </a>
        )),
    },
    {
      title: "Email",
      Icon: MailIcon,
      content: settings.email && (
        <a href={`mailto:${settings.email}`} className="hover:underline">
          {/* On narrow phones the address wraps before the @. */}
          {settings.email.split("@")[0]}
          <wbr />@{settings.email.split("@")[1]}
        </a>
      ),
    },
  ].filter((contact) => contact.content);

  if (contacts.length === 0) return null;

  return (
    <ul className={cn("grid gap-3", className)}>
      {contacts.map(({ title, Icon, content }) => (
        <li key={title} className="flex items-start gap-4 border border-black/15 bg-white p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-xs font-bold tracking-[0.2em] text-black/60 uppercase">{title}</h3>
            <div className="mt-1 font-semibold wrap-anywhere text-black">{content}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
