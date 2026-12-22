import mongoose from "mongoose";
import { env } from "./env.js";

let connectionPromise: Promise<void> | undefined;

mongoose.set("bufferCommands", false);

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  if (mongoose.connection.readyState !== 2) {
    connectionPromise = undefined;
  }

  if (!connectionPromise) {
    const attempt = mongoose.connect(env.databaseUrl, {
      dbName: env.databaseName,
      serverSelectionTimeoutMS: 10_000,
    });

    connectionPromise = attempt
      .then(() => {
        console.log("MongoDB connection established.");
      })
      .catch((error: unknown) => {
        connectionPromise = undefined;
        const detail = error instanceof Error ? error.message : String(error);
        console.error(`MongoDB connection failed: ${detail}`);
        throw error;
      });
  }

  await connectionPromise;
}
