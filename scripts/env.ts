import { existsSync } from "node:fs";
import { createClient } from "@libsql/client";

export function loadEnv() {
  // Earlier files win: loadEnvFile never overwrites a variable that is already set.
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

export function openDatabase() {
  loadEnv();
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error("TURSO_DATABASE_URL is not set. Copy .env.example to .env.local.");
  return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
}
