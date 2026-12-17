import { SettingsForm } from "@/components/admin/settings-form";
import { PageTitle } from "@/components/admin/ui";
import { defaultMenu } from "@/lib/menu";
import { requireAdminPage } from "@/server/auth";
import { listCategories } from "@/server/categories";
import { getSettings } from "@/server/settings";

export default async function SettingsPage() {
  await requireAdminPage();
  const [settings, all] = await Promise.all([getSettings(), listCategories()]);
  const categories = all.map(({ name, slug }) => ({ name, slug }));
  return (
    <div className="max-w-3xl">
      <PageTitle title="Settings" />
      <SettingsForm initial={{ ...settings, menu: settings.menu.length ? settings.menu : defaultMenu(categories, settings.leagues) }} categories={categories} />
    </div>
  );
}
