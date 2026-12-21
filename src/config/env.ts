import "dotenv/config";

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required. Set it in the backend .env file.");
}

let parsedDatabaseUrl: URL;
try {
  parsedDatabaseUrl = new URL(databaseUrl);
} catch {
  throw new Error("DATABASE_URL must be a valid MongoDB connection string.");
}

if (parsedDatabaseUrl.protocol !== "mongodb:" && parsedDatabaseUrl.protocol !== "mongodb+srv:") {
  throw new Error("DATABASE_URL must use the mongodb:// or mongodb+srv:// protocol.");
}

const port = Number(process.env.PORT ?? 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const nodeEnv = process.env.NODE_ENV ?? "development";
if (!["development", "test", "production"].includes(nodeEnv)) {
  throw new Error("NODE_ENV must be development, test, or production.");
}

export const env = {
  databaseUrl,
  nodeEnv,
  port,
} as const;
