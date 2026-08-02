import { loadRuntimeConfig } from "./lib/runtimeConfig";
import "./globals.css";

async function bootstrap() {
  await loadRuntimeConfig();

  const [{ createRoot }, { default: App }, { ErrorBoundary }, { initSentry }] = await Promise.all([
    import("react-dom/client"),
    import("./App.tsx"),
    import("./components/ErrorBoundary"),
    import("./lib/sentry"),
  ]);

  initSentry();

  const rootEl = document.getElementById("root");
  if (!rootEl) throw new Error("Root element #root not found");

  createRoot(rootEl).render(
    <ErrorBoundary fallbackTitle="Application failed to start">
      <App />
    </ErrorBoundary>
  );
}

bootstrap().catch((err) => {
  console.error("[bootstrap]", err);
  document.body.innerHTML =
    '<main style="font-family:system-ui;padding:2rem;text-align:center"><h1>Failed to start</h1><p>Check configuration and reload.</p></main>';
});
