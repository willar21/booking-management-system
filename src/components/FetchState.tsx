/**
 * API-003 helper — consistent loading / error / empty UI.
 */
import type { ReactNode } from "react";

export function FetchState({
  loading,
  error,
  empty,
  emptyMessage = "Nothing to show yet.",
  children,
  onRetry,
}: {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string;
  children: ReactNode;
  onRetry?: () => void;
}) {
  if (loading) {
    return (
      <div className="py-16 text-center text-slate-500 font-medium" role="status">
        Loading...
      </div>
    );
  }
  if (error) {
    return (
      <div className="py-16 text-center space-y-3" role="alert">
        <p className="text-red-600 font-medium">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-sm font-bold text-primary underline"
          >
            Try again
          </button>
        )}
      </div>
    );
  }
  if (empty) {
    return (
      <div className="py-16 text-center text-slate-500">{emptyMessage}</div>
    );
  }
  return <>{children}</>;
}
