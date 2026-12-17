import { Plus } from "lucide-react";

const QUESTIONS = [
  {
    question: "How do I order?",
    answer:
      "Tap Enquire on WhatsApp on any product, or Request Bulk Order for team and bulk quantities. We will confirm price, availability, payment and delivery with you in the chat.",
  },
  {
    question: "Shipping and Returns Info",
    answer:
      "We deliver across Sri Lanka, usually within 2 to 5 working days after we confirm your order. If a jersey arrives damaged or the size is wrong, contact us within 3 days with the tags still attached and we will arrange an exchange. Custom-printed jerseys cannot be exchanged for size.",
  },
  {
    question: "How do I choose the right size?",
    answer:
      "Player editions fit close to the body, so many customers choose one size up. If you are unsure, message us with your height and chest measurement.",
  },
];

// Native <details> works without any JavaScript.
export function Faq() {
  return (
    <div className="mt-6 text-left">
      {QUESTIONS.map((item) => (
        <details key={item.question} className="group border-b">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-bold uppercase [&::-webkit-details-marker]:hidden">
            {item.question}
            <Plus className="size-5 shrink-0 transition-transform group-open:rotate-45" />
          </summary>
          <p className="max-w-3xl pb-4 text-sm text-muted-foreground">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
