import { BannerManager } from "@/components/admin/banner-manager";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/auth";
import { listBannersForAdmin } from "@/server/banners";

export default async function BannersPage() {
  await requireAdminPage();
  const banners = await listBannersForAdmin();
  return (
    <div className="max-w-4xl">
      <PageTitle title="Banners & promotions" />
      <BannerManager banners={banners} />
    </div>
  );
}
