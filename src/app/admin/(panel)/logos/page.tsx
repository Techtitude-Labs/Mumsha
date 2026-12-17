import { LogosForm } from "@/components/admin/logos-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/auth";
import { getSettings } from "@/server/settings";

export default async function LogosPage() {
  await requireAdminPage();
  const { leagues, companies } = await getSettings();
  return (
    <div className="max-w-3xl">
      <PageTitle title="Leagues & Companies" />
      <LogosForm leagues={leagues} companies={companies} />
    </div>
  );
}
