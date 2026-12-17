// Moves the pictures the website points to (products, banners, categories, logos...)
// out of /public and into the database. Safe to run again: it only touches paths that still exist.
// Usage: npm run images:migrate            (copy into the database and rewrite the links)
//        npm run images:migrate -- --delete (also delete the moved files from /public)
import { existsSync, readdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { openDatabase } from "./env";

const TYPES: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" };
const PATH = /\/[\w.\/%() &–-]+\.(?:webp|jpe?g|png)/gi;

function sourceText(dir: string): string {
  return readdirSync(dir, { withFileTypes: true })
    .map((e) => (e.isDirectory() ? sourceText(path.join(dir, e.name)) : /\.(tsx?|css)$/.test(e.name) ? readFileSync(path.join(dir, e.name), "utf8") : ""))
    .join("\n");
}

const hash = (data: Buffer) => createHash("sha1").update(data).digest("hex");

function imageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? imageFiles(path.join(dir, e.name)) : TYPES[path.extname(e.name).toLowerCase()] ? [path.join(dir, e.name)] : [],
  );
}

async function main() {
  const remove = process.argv.includes("--delete");
  const client = openDatabase();
  const tables = (await client.execute("select name from sqlite_master where type='table' and name not like 'sqlite%' and name not like '\\_%' escape '\\' and name <> 'media'")).rows.map((r) => String(r.name));
  const ids = new Map<string, number>(); // public path -> media id
  const moved = new Set<string>();

  async function idFor(urlPath: string): Promise<number | null> {
    if (ids.has(urlPath)) return ids.get(urlPath)!;
    const file = path.join("public", decodeURI(urlPath));
    const mime = TYPES[path.extname(file).toLowerCase()];
    if (!mime || !existsSync(file) || file.includes("..")) return null;
    const data = readFileSync(file);
    const result = await client.execute({
      sql: "insert into media (name, mime_type, size, data) values (?, ?, ?, ?)",
      args: [path.basename(file), mime, statSync(file).size, data],
    });
    const id = Number(result.lastInsertRowid);
    ids.set(urlPath, id);
    moved.add(file);
    return id;
  }

  let changed = 0;
  for (const table of tables) {
    const info = (await client.execute(`pragma table_info("${table}")`)).rows;
    const columns = info.filter((c) => /text/i.test(String(c.type))).map((c) => String(c.name));
    for (const column of columns) {
      const rows = (await client.execute(`select rowid as rid, "${column}" as v from "${table}" where "${column}" like '%/%'`)).rows;
      for (const row of rows) {
        const before = String(row.v ?? "");
        let after = before;
        for (const match of new Set(before.match(PATH) ?? [])) {
          const id = await idFor(match);
          if (id) after = after.split(match).join(`/media/${id}`);
        }
        if (after !== before) {
          await client.execute({ sql: `update "${table}" set "${column}" = ? where rowid = ?`, args: [after, row.rid as number] });
          changed++;
        }
      }
    }
  }

  console.log(`Stored ${ids.size} pictures in the database and updated ${changed} fields.`);
  if (remove) {
    // Delete any picture in /public whose exact bytes are now in the database, except the files
    // the code itself refers to (defaults, the preloader, the footer...).
    const stored = new Set((await client.execute("select data from media")).rows.map((r) => hash(Buffer.from(r.data as ArrayBuffer))));
    const source = sourceText("src");
    const doomed: string[] = [];
    let kept = 0;
    for (const file of imageFiles("public")) {
      if (file.split(path.sep).includes("uploads") || !stored.has(hash(readFileSync(file)))) continue;
      if (source.includes(file.replace(/^public/, "").split(path.sep).join("/"))) kept++;
      else doomed.push(file);
    }
    for (const file of doomed) unlinkSync(file);
    console.log(`Deleted ${doomed.length} files from /public. Kept ${kept} that the code still uses.`);
  } else if (moved.size) {
    console.log("Run again with --delete after you have checked the site.");
  }
  client.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
