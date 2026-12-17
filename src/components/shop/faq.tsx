import { Plus } from "lucide-react";

const QUESTIONS = [
  {
    question: "How do bulk orders work?",
    answer:
      "Every jersey is made to order for teams, schools, companies and groups. 1) Choose a design and tap Request Bulk Order. 2) Tell us your quantity, sizes, colours and any names, numbers or logos. 3) We reply with the final price and a production time. 4) Once you confirm and pay, we make your order. 5) We deliver it to you.",
  },
  {
    question: "How much does a bulk order cost?",
    answer:
      "The price per piece falls as the quantity rises. Each product page shows a price guide by quantity. The final price depends on your quantity and customisation, and we confirm it with you before anything is made.",
  },
  {
    question: "Can I add names, numbers or a logo?",
    answer:
      "Yes. Write what you need in the Customisation box when you request your order, or send your logo on WhatsApp. We will show you what it will look like before we start.",
  },
  {
    question: "Shipping and Returns Info",
    answer:
      "We deliver across Sri Lanka, usually within 2 to 5 working days after we confirm your order. If a jersey arrives damaged or the size is wrong, contact us within 3 days with the tags still attached and we will arrange an exchange. Custom-printed jerseys cannot be exchanged for size.",
  },
  {
    question: "How do I choose the right size?",
    answer:
      "Player editions fit close to the body, so many customers choose one size up. For a bulk order, list how many of each size you need in your request. If you are unsure, message us with a few sample heights and chest measurements and we will suggest the split.",
  },
  {
    question: "How long does production take?",
    answer:
      "Every order is made after you confirm it, so there is no ready stock. We give you a production time with your price, and it depends on the quantity and the customisation.",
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
