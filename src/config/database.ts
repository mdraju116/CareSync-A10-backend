import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(env.databaseUrl, {
      dbName: env.databaseName,
      serverSelectionTimeoutMS: 10_000,
    });
    console.log("MongoDB connection established.");
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`MongoDB connection failed: ${detail}`);
    throw error;
  }
}
