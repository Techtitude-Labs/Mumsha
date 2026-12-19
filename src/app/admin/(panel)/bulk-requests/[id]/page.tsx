import { Mail } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BulkActions } from "@/components/admin/bulk-actions";
import { BulkBadge } from "@/components/admin/list";
import { PageTitle, Panel, outlineButton, smallButton } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/icons";
import { CONTACT_CATEGORY } from "@/lib/constants";
import { tierFor, tierPrice, tierQuantity } from "@/lib/bulk-pricing";
import { formatDateTime } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { requireAdminPage } from "@/server/auth";
import { getBulkRequest } from "@/server/bulk-requests";
import { getSettings } from "@/server/settings";

export default async function BulkRequestPage({ params }: PageProps<"/admin/bulk-requests/[id]">) {
  await requireAdminPage();
  const id = Number((await params).id);
  const request = Number.isInteger(id) ? await getBulkRequest(id) : null;
  if (!request) notFound();
  const { shopName, bulkPricing, fabrics } = await getSettings();
  // A request for a fabric is guided by that fabric's own prices.
  const tier = tierFor(request.fabric ? (fabrics.find((f) => f.name === request.fabric)?.tiers ?? []) : bulkPricing, request.quantity);

  const fromContactPage = request.categoryName === CONTACT_CATEGORY;
  const greeting = `Hello ${request.customerName}, this is ${shopName}. Thank you for ${fromContactPage ? "your message about" : "your bulk order request for"} ${request.quantity} x ${request.productName}.`;
  const chat = whatsappLink(request.phone, greeting);
  const mail = `mailto:${encodeURIComponent(request.email).replace("%40", "@")}?subject=${encodeURIComponent(`Your ${fromContactPage ? "enquiry" : "bulk order request"}: ${request.productName}`)}&body=${encodeURIComponent(greeting)}`;

  const facts: [string, string][] = [
    ["Customer", request.customerName],
    ["Business", request.organisation],
    ["Email", request.email],
    ["WhatsApp / phone", request.phone],
    ["Submitted", formatDateTime(request.createdAt)],
  ];
  const order: [string, string][] = [
    [fromContactPage ? "Needs" : "Product", request.productName],
    [fromContactPage ? "Sent from" : "Category", request.categoryName],
    ...(request.fabric ? ([["Fabric", request.fabric]] as [string, string][]) : []),
    ["Quantity", String(request.quantity)],
    ...(tier ? ([["Current price guide", `${tierPrice(tier)} per piece (${tierQuantity(tier)})`]] as [string, string][]) : []),
    ["Sizes", request.sizes.map((s) => `${s.size} × ${s.quantity}`).join(", ")],
    ["Colours", request.colors],
    ["Customisation", request.customisation],
    ["Message", request.message],
  ];
  const list = (rows: [string, string][]) => (
    <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="font-semibold">{term}</dt>
          <dd className="break-words whitespace-pre-line">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div className="max-w-5xl">
      <PageTitle title={`Request #${request.id}`}>
        <span className="flex flex-wrap items-center gap-2">
          <BulkBadge status={request.status} />
          <Link href="/admin/bulk-requests" className={outlineButton}>All requests</Link>
        </span>
      </PageTitle>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Contact">
            {list(facts)}
            <div className="mt-4 flex flex-wrap gap-2">
              {chat && (
                <a href={chat} target="_blank" rel="noopener noreferrer" className={outlineButton}>
                  <WhatsAppIcon className="size-4" /> WhatsApp
                </a>
              )}
              <a href={mail} className={outlineButton}>
                <Mail className="size-4" /> Email
              </a>
            </div>
          </Panel>
          <Panel title="What they want">
            {request.productImage && (
              // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail
              <img src={request.productImage} alt={request.productName} className="mb-3 size-28 border bg-muted object-contain" />
            )}
            {list(order)}
            {request.productId && (
              <Link href={`/admin/products/${request.productId}`} className={`${smallButton} mt-3`}>Open product</Link>
            )}
          </Panel>
        </div>
        <BulkActions key={request.id} id={request.id} status={request.status} adminNote={request.adminNote} customerName={request.customerName} />
      </div>
    </div>
  );
}
