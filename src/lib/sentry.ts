import * as Sentry from "@sentry/react";
import { logger } from "@/lib/logger";

let initialized = false;

/** Optional — set VITE_SENTRY_DSN to enable production error monitoring */
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn || initialized) return;
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,
    sendDefaultPii: false,
  });
  initialized = true;
  logger.warn("Sentry initialized");
}

export function captureException(err: unknown, context?: Record<string, unknown>) {
  if (initialized) {
    Sentry.captureException(err, { extra: context });
  }
  logger.error("captured exception", err, context);
}

export { Sentry };
