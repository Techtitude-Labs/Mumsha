import Link from "next/link";
import { storageStats } from "@/server/media";

// Turso's plan allowance for this database.
export const LIMIT_GB = 5;
const LIMIT_BYTES = LIMIT_GB * 1024 * 1024 * 1024;

export function formatBytes(bytes: number) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  return `${Math.max(0, Math.round(bytes / 1024))} KB`;
}

/** How much of the Turso allowance the database uses, worked out from what is stored. */
export async function StorageCard({ showDetails = true }: { showDetails?: boolean }) {
  const stats = await storageStats();
  const used = Math.max(stats.databaseBytes, stats.pictureBytes);
  const percent = Math.min(100, (used / LIMIT_BYTES) * 100);

  return (
    <section aria-label="Storage" className="border bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Storage</h2>
        {showDetails && <Link href="/admin/storage" className="text-sm font-semibold text-sky-700 hover:underline">Details</Link>}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-3xl font-bold">
          {formatBytes(used)} <span className="text-sm font-medium text-muted-foreground">of {LIMIT_GB} GB used</span>
        </p>
        <p className="text-sm font-bold">{percent < 0.1 ? "<0.1" : percent.toFixed(1)}%</p>
      </div>
      <div
        role="progressbar"
        aria-label="Storage used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent * 10) / 10}
        className="mt-3 h-3 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full min-w-3 rounded-full bg-sky-700" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {formatBytes(Math.max(0, LIMIT_BYTES - used))} free · photos are stored on Cloudinary
        {stats.pictureCount > 0 && ` · ${stats.pictureCount} still in the database (${formatBytes(stats.pictureBytes)})`}
      </p>
    </section>
  );
}
