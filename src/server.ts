import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

async function startServer(): Promise<void> {
  await connectDatabase();
  app.listen(env.port, () => {
    console.log(`CareSync API listening on port ${env.port}`);
  });
}

void startServer().catch((error: unknown) => {
  console.error("Server startup aborted because the database is unavailable.");
  process.exitCode = 1;
});
