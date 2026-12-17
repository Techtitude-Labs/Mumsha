import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { openDatabase } from "./env";

async function main() {
  const client = openDatabase();
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  client.close();
  console.log("Database is up to date.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
