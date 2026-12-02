import { ensureDbSchemaOnly } from "./index";
import { seedDatabaseIfEmpty } from "./seed-data";

async function main() {
  await ensureDbSchemaOnly();
  await seedDatabaseIfEmpty();
  console.log("Seed completed successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
