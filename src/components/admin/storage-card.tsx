import Link from "next/link";
import { Suspense } from "react";
import { cloudinaryUsage } from "@/server/images";
import { storageStats } from "@/server/media";

// Turso's plan allowance for this database.
const TURSO_LIMIT_GB = 5;
const GB = 1024 ** 3;

function formatBytes(bytes: number) {
  if (bytes >= GB) return `${(bytes / GB).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  return `${Math.max(0, Math.round(bytes / 1024))} KB`;
}

/** Database (Turso) and photo (Cloudinary) storage, each against its own allowance. */
export function StorageCard({ showDetails = true }: { showDetails?: boolean }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <TursoCard showDetails={showDetails} />
      <Suspense fallback={<Card title="Cloudinary (photos)"><p className="mt-2 text-sm text-muted-foreground">Checking usage…</p></Card>}>
        <CloudinaryCard showDetails={showDetails} />
      </Suspense>
    </div>
  );
}

/** Worked out from what is stored in the database. */
async function TursoCard({ showDetails }: { showDetails: boolean }) {
  const stats = await storageStats();
  const used = Math.max(stats.databaseBytes, stats.pictureBytes);
  const limit = TURSO_LIMIT_GB * GB;

  return (
    <Card
      title="Turso (database)"
      action={showDetails && <Link href="/admin/storage" className="text-sm font-semibold text-sky-700 hover:underline">Details</Link>}
    >
      <Meter label="Turso storage used" used={formatBytes(used)} total={`${TURSO_LIMIT_GB} GB`} percent={(used / limit) * 100} />
      <p className="mt-2 text-xs text-muted-foreground">
        {formatBytes(Math.max(0, limit - used))} free
        {stats.pictureCount > 0 && ` · includes ${stats.pictureCount} pictures (${formatBytes(stats.pictureBytes)})`}
      </p>
    </Card>
  );
}

async function CloudinaryCard({ showDetails }: { showDetails: boolean }) {
  const usage = await cloudinaryUsage();
  const title = "Cloudinary (photos)";

  if (usage.status !== "ok") {
    return (
      <Card title={title}>
        <p className="mt-2 text-sm text-muted-foreground">
          {usage.status === "off"
            ? "Cloudinary is not set up on this site."
            : "Could not get the usage from Cloudinary just now. Refresh the page to try again."}
        </p>
      </Card>
    );
  }

  const { credits, storageBytes, storageLimitBytes } = usage;
  // On credit plans (such as Free) 1 credit is 1 GB of storage, shared with bandwidth and transformations.
  return (
    <Card title={title}>
      {credits ? (
        <Meter label="Cloudinary allowance used" used={`${credits.used.toFixed(2)} GB`} total={`${credits.limit} GB`} percent={(credits.used / credits.limit) * 100} />
      ) : storageLimitBytes ? (
        <Meter label="Cloudinary storage used" used={formatBytes(storageBytes)} total={formatBytes(storageLimitBytes)} percent={(storageBytes / storageLimitBytes) * 100} />
      ) : (
        <p className="mt-2 text-3xl font-bold">{formatBytes(storageBytes)}</p>
      )}
      {/* The overview shows the free space, like the Turso card; the Storage page adds the breakdown. */}
      {showDetails && (credits || storageLimitBytes) ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {credits
            ? `${Math.max(0, credits.limit - credits.used).toFixed(2)} GB`
            : formatBytes(Math.max(0, (storageLimitBytes ?? 0) - storageBytes))} free
        </p>
      ) : null}
      {!showDetails && (
        <>
          <p className="mt-2 text-xs text-muted-foreground">
            {credits && `${Math.max(0, credits.limit - credits.used).toFixed(2)} GB free · `}
            Photos {formatBytes(storageBytes)} ({usage.files} files) · bandwidth {formatBytes(usage.bandwidthBytes)} · {usage.transformations} transformations
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {usage.plan} plan{credits && " · one shared allowance for photos, bandwidth and transformations"} · updated {usage.updated}
          </p>
        </>
      )}
    </Card>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="border bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Meter({ label, used, total, percent }: { label: string; used: string; total: string; percent: number }) {
  const value = Math.min(100, percent);
  return (
    <>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-3xl font-bold">
          {used} <span className="text-sm font-medium text-muted-foreground">of {total} used</span>
        </p>
        <p className="text-sm font-bold">{value < 0.1 ? "<0.1" : value.toFixed(1)}%</p>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 10) / 10}
        className="mt-3 h-3 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full min-w-3 rounded-full bg-sky-700" style={{ width: `${value}%` }} />
      </div>
    </>
  );
}
