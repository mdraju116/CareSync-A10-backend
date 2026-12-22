import type { RequestHandler } from "express";
import { ApiError } from "../utils/ApiError.js";

interface Bucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(limit: number, windowMs: number): RequestHandler {
  const buckets = new Map<string, Bucket>();
  let requestsSinceCleanup = 0;
  return (request, response, next) => {
    const now = Date.now();
    requestsSinceCleanup += 1;
    if (requestsSinceCleanup >= 100) {
      requestsSinceCleanup = 0;
      for (const [bucketKey, bucketValue] of buckets) {
        if (bucketValue.resetAt <= now) buckets.delete(bucketKey);
      }
    }
    const key = request.ip || "unknown";
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > limit) {
      response.setHeader("Retry-After", Math.ceil((bucket.resetAt - now) / 1000));
      next(new ApiError(429, "Too many requests. Please try again later."));
      return;
    }
    next();
  };
}
