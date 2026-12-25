import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { seedInitialAdmin } from "./modules/auth/auth.service.js";
import { ensurePrescriptionIndexes } from "./modules/prescriptions/prescription.model.js";

async function startServer(): Promise<void> {
  await connectDatabase();
  await ensurePrescriptionIndexes();
  await seedInitialAdmin();
  app.listen(env.port, () => {
    console.log(`CareSync API listening on port ${env.port}`);
  });
}

void startServer().catch((error: unknown) => {
  console.error("Server startup aborted because the database is unavailable.");
  process.exitCode = 1;
});
