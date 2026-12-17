import { BulkPricingForm } from "@/components/admin/bulk-pricing-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/auth";
import { getSettings } from "@/server/settings";

export default async function BulkPricingPage() {
  await requireAdminPage();
  const { bulkPricing, fabrics, currency } = await getSettings();
  return (
    <div className="max-w-3xl">
      <PageTitle title="Bulk Pricing" />
      <BulkPricingForm initial={bulkPricing} fabrics={fabrics} currency={currency} />
    </div>
  );
}
