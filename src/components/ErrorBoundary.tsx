import React from "react";
import { Button } from "@/components/ui/button";

interface Props {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

/**
 * ERR-001 — Prevent a single component crash from blanking the entire app.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[40vh] flex flex-col items-center justify-center gap-4 p-8 text-center">
          <h2 className="text-2xl font-bold text-slate-900">
            {this.props.fallbackTitle || "Something went wrong"}
          </h2>
          <p className="text-slate-500 max-w-md text-sm">
            {this.state.error?.message || "An unexpected error occurred. Try again or refresh the page."}
          </p>
          <div className="flex gap-3">
            <Button type="button" onClick={this.handleReset}>
              Try again
            </Button>
            <Button type="button" variant="outline" onClick={() => window.location.assign("/")}>
              Go home
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
