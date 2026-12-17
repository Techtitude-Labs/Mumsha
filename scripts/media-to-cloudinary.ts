// Moves images stored in the Turso `media` table to Cloudinary and rewrites every
// /media/<id> link to the Cloudinary URL. Safe to run again.
// Usage: npm run images:cloudinary            (upload + rewrite links, keep the database copies)
//        npm run images:cloudinary -- --delete (also empty the moved rows from the media table)
import { v2 as cloudinary } from "cloudinary";
import { openDatabase } from "./env";

async function main() {
  const remove = process.argv.includes("--delete");
  const client = openDatabase();
  const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret } = process.env;
  if (!cloud_name || !api_key || !api_secret) throw new Error("Cloudinary variables are not set in .env.local.");
  cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
  await cloudinary.api.ping();

  const tables = (await client.execute("select name from sqlite_master where type='table' and name not like 'sqlite%' and name not like '\\_%' escape '\\' and name <> 'media'")).rows.map((r) => String(r.name));
  const media = (await client.execute("select id, name, mime_type, data from media order by id")).rows;
  const urls = new Map<number, string>();
  for (const row of media) {
    const id = Number(row.id);
    const data = Buffer.from(row.data as ArrayBuffer);
    const result = await new Promise<{ secure_url: string }>((resolve, reject) =>
      cloudinary.uploader
        .upload_stream({ folder: "jersey-store", resource_type: "image", public_id: `media-${id}`, overwrite: true }, (e, r) => (e || !r ? reject(e ?? new Error("no result")) : resolve(r)))
        .end(data),
    );
    urls.set(id, result.secure_url);
    console.log(`uploaded media ${id} (${row.name})`);
  }

  let changed = 0;
  for (const table of tables) {
    const info = (await client.execute(`pragma table_info("${table}")`)).rows;
    for (const col of info.filter((c) => /text/i.test(String(c.type))).map((c) => String(c.name))) {
      const rows = (await client.execute(`select rowid as rid, "${col}" as v from "${table}" where "${col}" like '%/media/%'`)).rows;
      for (const row of rows) {
        const before = String(row.v ?? "");
        const after = before.replace(/\/media\/(\d+)(?!\d)/g, (m, id) => urls.get(Number(id)) ?? m);
        if (after !== before) {
          await client.execute({ sql: `update "${table}" set "${col}" = ? where rowid = ?`, args: [after, row.rid as number] });
          changed++;
        }
      }
    }
  }
  console.log(`Uploaded ${urls.size} images, updated ${changed} fields.`);

  if (remove) {
    const left = new Set<number>();
    for (const table of tables) {
      const info = (await client.execute(`pragma table_info("${table}")`)).rows;
      for (const col of info.filter((c) => /text/i.test(String(c.type))).map((c) => String(c.name))) {
        for (const r of (await client.execute(`select "${col}" as v from "${table}" where "${col}" like '%/media/%'`)).rows)
          for (const m of String(r.v).matchAll(/\/media\/(\d+)/g)) left.add(Number(m[1]));
      }
    }
    const doomed = [...urls.keys()].filter((id) => !left.has(id));
    for (const id of doomed) await client.execute({ sql: "delete from media where id = ?", args: [id] });
    console.log(`Deleted ${doomed.length} rows from the media table.`);
  }
  client.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
