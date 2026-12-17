import "server-only";
import { cache } from "react";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { setCurrency } from "@/lib/format";
import { DEFAULT_SETTINGS, settingsSchema, type Settings } from "@/lib/settings";

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.select().from(siteSettings);
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (!(row.key in DEFAULT_SETTINGS)) continue;
    const field = settingsSchema.shape[row.key as keyof Settings];
    const parsed = field.safeParse(JSON.parse(row.value));
    if (parsed.success) merged[row.key] = parsed.data;
  }
  const settings = merged as Settings;
  setCurrency(settings.currency);
  return settings;
});

export async function saveSettings(input: Partial<Settings>): Promise<void> {
  const entries = Object.entries(input);
  if (entries.length === 0) return;
  await db.transaction(async (tx) => {
    for (const [key, value] of entries) {
      const serialized = JSON.stringify(value);
      await tx
        .insert(siteSettings)
        .values({ key, value: serialized })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value: serialized, updatedAt: new Date() },
        });
    }
  });
}
