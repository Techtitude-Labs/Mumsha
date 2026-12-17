/** Asks for the admin email and password and writes them, hashed, to .env.local. */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "../src/lib/password";

const FILE = ".env.local";

function prompt() {
  let hidden = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!hidden) process.stdout.write(chunk);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  const lines = rl[Symbol.asyncIterator]();
  return {
    async ask(question: string, secret = false) {
      process.stdout.write(question);
      hidden = secret;
      const { value } = await lines.next();
      hidden = false;
      if (secret) process.stdout.write("\n");
      return String(value ?? "").trim();
    },
    close: () => rl.close(),
  };
}

function setVariable(content: string, key: string, value: string): string {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  return pattern.test(content) ? content.replace(pattern, () => line) : `${content}\n${line}`;
}

async function main() {
  const io = prompt();
  const email = (await io.ask("Admin email: ")).toLowerCase();
  const password = await io.ask("Admin password (at least 10 characters): ", true);
  const again = await io.ask("Repeat the password: ", true);
  io.close();

  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That is not a valid email address.");
  if (password.length < 10) throw new Error("Use at least 10 characters.");
  if (password !== again) throw new Error("The passwords did not match.");

  const source = existsSync(FILE) ? FILE : ".env.example";
  let content = readFileSync(source, "utf8");
  content = setVariable(content, "ADMIN_EMAIL", email);
  content = setVariable(content, "ADMIN_PASSWORD_HASH", await hashPassword(password));
  if (!/^AUTH_SECRET=.{32,}$/m.test(content)) {
    content = setVariable(content, "AUTH_SECRET", randomBytes(32).toString("hex"));
  }
  writeFileSync(FILE, content.trimEnd() + "\n");
  console.log(`Saved to ${FILE}. Restart the server, then sign in at /admin.`);
  console.log("For hosting, copy ADMIN_EMAIL, ADMIN_PASSWORD_HASH and AUTH_SECRET into your host's settings.");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
