type LogContext = Record<string, unknown>;

/**
 * ERR-002 — structured client logging.
 * When Sentry DSN is set, errors are also forwarded (see sentry.ts).
 */
export const logger = {
  error(message: string, err?: unknown, context?: LogContext) {
    const detail = err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : err;
    console.error(`[app] ${message}`, { detail, ...context });
    // Dynamic import avoided to prevent cycles; sentry.captureException called from call sites when needed
    void import("./sentry")
      .then((m) => {
        if (err !== undefined) m.captureException(err, { message, ...context });
      })
      .catch(() => undefined);
  },
  warn(message: string, context?: LogContext) {
    console.warn(`[app] ${message}`, context);
  },
};
