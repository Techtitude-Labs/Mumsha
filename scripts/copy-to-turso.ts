// One-off: copies every row from the local file database into the database named in .env.local
// (Turso). Refuses to run if the target already has data. Run `npm run db:migrate` first.
import { createClient } from "@libsql/client";
import { openDatabase } from "./env";

async function main() {
  const target = openDatabase();
  if ((process.env.TURSO_DATABASE_URL ?? "").startsWith("file:")) throw new Error("The target is a local file; nothing to copy.");
  const source = createClient({ url: "file:local.db" });

  const tables = (await source.execute("select name from sqlite_master where type='table' and name not like 'sqlite%' and name not like '\\_%' escape '\\' and name <> '__drizzle_migrations' and name <> 'media'")).rows.map((r) => String(r.name));
  // Parents before children.
  const deps = new Map<string, string[]>();
  for (const t of tables) {
    const fks = (await source.execute(`pragma foreign_key_list("${t}")`)).rows.map((r) => String(r.table));
    deps.set(t, fks.filter((f) => f !== t && tables.includes(f)));
  }
  const order: string[] = [];
  const visit = (t: string) => {
    if (order.includes(t)) return;
    deps.get(t)!.forEach(visit);
    order.push(t);
  };
  tables.forEach(visit);

  // Migration 0002 seeds sample banners; the local copy replaces them.
  await target.execute("delete from banners");

  for (const t of order) {
    const [{ n }] = (await target.execute(`select count(*) as n from "${t}"`)).rows as unknown as { n: number }[];
    if (Number(n) > 0) throw new Error(`Table ${t} on the target already has rows; stopping.`);
  }

  for (const t of order) {
    const rows = (await source.execute(`select * from "${t}"`)).rows;
    if (rows.length === 0) continue;
    const cols = Object.keys(rows[0]).filter((k) => isNaN(Number(k)));
    const sql = `insert into "${t}" (${cols.map((c) => `"${c}"`).join(",")}) values (${cols.map(() => "?").join(",")})`;
    for (let i = 0; i < rows.length; i += 50) {
      await target.batch(rows.slice(i, i + 50).map((r) => ({ sql, args: cols.map((c) => r[c] as never) })), "write");
    }
    console.log(`${t}: ${rows.length} rows`);
  }
  console.log("Done.");
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
