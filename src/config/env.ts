import "dotenv/config";

const databaseUrl = process.env.MONGODB_URI?.trim();

if (!databaseUrl) {
  throw new Error("MONGODB_URI is required. Set it in the backend .env file.");
}

let parsedDatabaseUrl: URL;
try {
  parsedDatabaseUrl = new URL(databaseUrl);
} catch {
  throw new Error("MONGODB_URI must be a valid MongoDB connection string.");
}

if (parsedDatabaseUrl.protocol !== "mongodb:" && parsedDatabaseUrl.protocol !== "mongodb+srv:") {
  throw new Error("MONGODB_URI must use the mongodb:// or mongodb+srv:// protocol.");
}

const port = Number(process.env.PORT ?? 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const nodeEnv = process.env.NODE_ENV ?? "development";
if (!["development", "test", "production"].includes(nodeEnv)) {
  throw new Error("NODE_ENV must be development, test, or production.");
}

const configuredClientUrl = process.env.CLIENT_URL ?? "http://localhost:3000";
let clientOrigin: string;
try {
  const clientUrl = new URL(configuredClientUrl);
  if (clientUrl.protocol !== "http:" && clientUrl.protocol !== "https:") {
    throw new Error("unsupported protocol");
  }
  clientOrigin = clientUrl.origin;
} catch {
  throw new Error("CLIENT_URL must be a valid HTTP or HTTPS URL.");
}

export const env = {
  databaseUrl,
  nodeEnv,
  port,
  clientOrigin,
} as const;
