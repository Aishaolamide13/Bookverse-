import { ensureSchema, query } from "../src/lib/db";

async function main() {
  await ensureSchema();
  const rows = await query<{ n: number }>("select count(*)::int as n from users");
  console.log(`Schema ready. Users: ${rows[0]?.n ?? 0}`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
