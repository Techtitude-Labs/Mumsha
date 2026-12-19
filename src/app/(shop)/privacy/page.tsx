import type { Metadata } from "next";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Privacy Policy" };

const SECTIONS = [
  {
    title: "What we collect",
    body: "When you message us on WhatsApp we receive your phone number and whatever you send us, such as your name and delivery address.",
  },
  {
    title: "How we use it",
    body: "We use these details only to confirm, deliver and support your order. We share your name, address and phone number with the delivery service. We do not sell your information.",
  },
  {
    title: "What stays on your device",
    body: "Jerseys you save are kept in your browser so they are still there when you return. We do not use advertising or tracking cookies.",
  },
  {
    title: "Your choices",
    body: "Contact us if you want to see, correct or delete the details we hold about you.",
  },
  {
    title: "Orders and payment",
    body: "An order is accepted once we confirm it. We never ask for card numbers or banking passwords.",
  },
];

export default async function PrivacyPage() {
  const { shopName } = await getSettings();
  return (
    <div className="wrap py-10">
      <div className="max-w-2xl">
        <h1 className="section-title mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">How {shopName} handles your information.</p>
        {SECTIONS.map((section) => (
          <section key={section.title} className="mt-6">
            <h2 className="mb-1 font-bold uppercase">{section.title}</h2>
            <p className="text-sm leading-relaxed">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
