import { readFileSync, writeFileSync } from "node:fs";

const sql = readFileSync("src/lib/schema.sql", "utf8");
const escaped = sql.replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
writeFileSync(
  "src/lib/schema.ts",
  `// Generated from schema.sql by scripts/gen-schema.mjs. Keep both in sync.\nexport const SCHEMA_SQL = String.raw\`${escaped}\`;\n`,
);
console.log("Wrote src/lib/schema.ts");
