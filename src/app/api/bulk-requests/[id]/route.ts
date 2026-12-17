import { bulkUpdateSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, parseId, readBody, requireAdmin, route } from "@/server/api";
import { deleteBulkRequest, updateBulkRequest } from "@/server/bulk-requests";

type Context = { params: Promise<{ id: string }> };

export const PATCH = route<Context>(async (request, { params }) => {
  const admin = await requireAdmin();
  const id = parseId((await params).id);
  const patch = await readBody(request, bulkUpdateSchema);
  const row = await updateBulkRequest(id, patch);
  await logActivity(admin, patch.status ? `Marked the bulk request from ${row.customerName} as ${patch.status}` : `Updated notes on the bulk request from ${row.customerName}`);
  return json({ request: row });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  const admin = await requireAdmin();
  const row = await deleteBulkRequest(parseId((await params).id));
  await logActivity(admin, `Deleted the bulk request from ${row.customerName}`);
  return json({ ok: true });
});
