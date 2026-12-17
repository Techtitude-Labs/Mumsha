import { MediaDelete } from "@/components/admin/media-delete";
import { StorageCard } from "@/components/admin/storage-card";
import { PageTitle, Panel } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/auth";
import { databaseLocation, listMedia, storageStats, usedMediaIds } from "@/server/media";

const size = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default async function StoragePage() {
  await requireAdminPage();
  const [stats, pictures, used] = await Promise.all([storageStats(), listMedia(), usedMediaIds()]);
  const where = databaseLocation();
  const figures = [
    ["Stored pictures", `${stats.pictureCount} (${size(stats.pictureBytes)})`],
    ["Not used anywhere", String(pictures.filter((p) => !used.has(p.id)).length)],
  ];

  return (
    <div className="max-w-5xl space-y-5">
      <PageTitle title="Storage" />
      <StorageCard showDetails={false} />
      <div className="grid gap-3 sm:grid-cols-2">
        {figures.map(([label, value]) => (
          <Panel key={label}>
            <p className="text-xs font-semibold text-muted-foreground uppercase">{label}</p>
            <p className="mt-1 text-lg font-bold break-words">{value}</p>
          </Panel>
        ))}
      </div>
      {!where.remote && (
        <p className="border border-amber-300 bg-amber-50 p-3 text-sm">
          The site is using a file on this computer. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to the environment to store the pictures in your Turso database.
        </p>
      )}
      <Panel title="Pictures in the database">
        {pictures.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pictures yet. Images you upload in the admin are kept here.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {pictures.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 border p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/${p.id}`} alt={p.name} loading="lazy" className="aspect-square w-full bg-muted object-contain" />
                <p className="truncate text-xs font-medium" title={p.name}>{p.name}</p>
                <p className="text-xs text-muted-foreground">
                  {size(p.size)} · {used.has(p.id) ? "In use" : "Not used"}
                </p>
                {!used.has(p.id) && <MediaDelete id={p.id} name={p.name} />}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
