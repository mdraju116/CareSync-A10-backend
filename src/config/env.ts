import "dotenv/config";
import { createPrivateKey } from "node:crypto";

const databaseUrl = process.env.MONGODB_URI?.trim();
const databaseName = process.env.MONGODB_DB_NAME?.trim() || "caresync_db";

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

const configuredClientUrls = (process.env.CLIENT_URLS?.trim() || process.env.CLIENT_URL?.trim() || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const clientOrigins = new Set<string>();
for (const configuredClientUrl of configuredClientUrls) {
  try {
    const clientUrl = new URL(configuredClientUrl);
    if (clientUrl.protocol !== "http:" && clientUrl.protocol !== "https:") {
      throw new Error("unsupported protocol");
    }
    clientOrigins.add(clientUrl.origin);
  } catch {
    throw new Error("CLIENT_URLS must contain valid HTTP or HTTPS URLs separated by commas.");
  }
}

const jwtSecret = process.env.JWT_SECRET?.trim();
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error("JWT_SECRET is required and must contain at least 32 characters.");
}

const jwtExpiresIn = process.env.JWT_EXPIRES_IN?.trim() || "7d";
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || undefined;
const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || undefined;
const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const imgbbApiKey = process.env.IMGBB_API_KEY?.trim() || undefined;
const sslcommerzStoreId = process.env.SSLCOMMERZ_STORE_ID?.trim() || undefined;
const sslcommerzStorePassword = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim() || undefined;
const sslcommerzIsLive = process.env.SSLCOMMERZ_IS_LIVE === "true";
const jaasAppId = process.env.JAAS_APP_ID?.trim() || undefined;
const jaasApiKeyId = process.env.JAAS_API_KEY_ID?.trim() || undefined;
const rawJaasPrivateKey = process.env.JAAS_PRIVATE_KEY?.trim();
const unquotedJaasPrivateKey = rawJaasPrivateKey?.replace(/^['\"]|['\"]$/g, "");
const jaasPrivateKey = unquotedJaasPrivateKey
  ?.replace(/\\\\n/g, "\n")
  .replace(/\\n/g, "\n")
  .replace(/\\r\\n?/g, "\n") || undefined;
if ([jaasAppId, jaasApiKeyId, jaasPrivateKey].some(Boolean) && ![jaasAppId, jaasApiKeyId, jaasPrivateKey].every(Boolean)) {
  throw new Error("Set JAAS_APP_ID, JAAS_API_KEY_ID, and JAAS_PRIVATE_KEY together.");
}
if (jaasPrivateKey) {
  try {
    const signingKey = createPrivateKey({ key: jaasPrivateKey, format: "pem" });
    if (signingKey.asymmetricKeyType !== "rsa") throw new Error("not RSA");
  } catch {
    throw new Error("JAAS_PRIVATE_KEY must be the complete RSA private key PEM downloaded from JaaS; preserve its PEM header and footer.");
  }
}
const apiBaseUrl = process.env.API_BASE_URL?.trim() || `http://localhost:${port}`;
try {
  const parsedApiBaseUrl = new URL(apiBaseUrl);
  if (parsedApiBaseUrl.protocol !== "http:" && parsedApiBaseUrl.protocol !== "https:") throw new Error();
} catch {
  throw new Error("API_BASE_URL must be a valid HTTP or HTTPS URL.");
}
const initialAdminName = process.env.INITIAL_ADMIN_NAME?.trim() || undefined;
const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase() || undefined;
const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD || undefined;
const initialAdminValues = [initialAdminName, initialAdminEmail, initialAdminPassword];
if (initialAdminValues.some(Boolean) && !initialAdminValues.every(Boolean)) {
  throw new Error("Set INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_PASSWORD together.");
}
if (initialAdminPassword && (initialAdminPassword.length < 6 || !/[A-Z]/.test(initialAdminPassword) || !/[a-z]/.test(initialAdminPassword))) {
  throw new Error("INITIAL_ADMIN_PASSWORD must be at least 6 characters and include uppercase and lowercase letters.");
}

export const env = {
  databaseName,
  databaseUrl,
  googleClientId,
  geminiApiKey,
  geminiModel,
  imgbbApiKey,
  sslcommerzStoreId,
  sslcommerzStorePassword,
  sslcommerzIsLive,
  jaasAppId,
  jaasApiKeyId,
  jaasPrivateKey,
  apiBaseUrl: apiBaseUrl.replace(/\/$/, ""),
  initialAdminEmail,
  initialAdminName,
  initialAdminPassword,
  jwtExpiresIn,
  jwtSecret,
  nodeEnv,
  port,
  clientOrigins,
} as const;
