import { ProfileForm } from "@/components/admin/profile-form";
import { PageTitle, Panel } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { listActivity } from "@/server/activity";
import { requireAdminPage } from "@/server/auth";

export default async function ProfilePage() {
  const admin = await requireAdminPage();
  const activity = await listActivity(30);
  return (
    <div className="max-w-3xl space-y-4">
      <PageTitle title="Admin profile" />
      <Panel title="Account">
        <p className="text-sm">Signed in as <strong>{admin.email}</strong></p>
        {admin.lastLoginAt && <p className="text-xs text-muted-foreground">Last sign-in {formatDateTime(admin.lastLoginAt)}</p>}
      </Panel>
      <ProfileForm initialName={admin.name} />
      <Panel title="Activity">
        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {activity.map((entry) => (
              <li key={entry.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{entry.summary}</span>
                <span className="text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
