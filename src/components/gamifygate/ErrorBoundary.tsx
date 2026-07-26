// ============================================================
// ErrorBoundary - Catches render/runtime errors inside game components
// Shows a user-friendly fallback with a Retry button
// ============================================================

"use client";

import React from "react";

interface Props {
  /** Optional label shown in the fallback (e.g. the game name) */
  gameName?: string;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Log to console so developers can investigate
    console.error("[GameErrorBoundary]", error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center gap-6 rounded-xl border-2 border-destructive/40 bg-destructive/5 p-10 text-center">
          <div className="text-5xl select-none" aria-hidden>
            ⚠️
          </div>

          <div className="space-y-1">
            <p className="text-lg font-semibold text-foreground">
              {this.props.gameName
                ? `${this.props.gameName} crashed`
                : "The game crashed"}
            </p>
            <p className="text-sm text-muted-foreground max-w-sm">
              Something unexpected went wrong while running the game.
              {this.state.error?.message ? (
                <>
                  {" "}
                  <span className="font-mono text-xs opacity-70">
                    ({this.state.error.message})
                  </span>
                </>
              ) : null}
            </p>
          </div>

          <button
            onClick={this.handleRetry}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 active:opacity-75"
          >
            🔄 Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Convenience wrapper — wraps children in an ErrorBoundary.
 *
 * Usage:
 *   <WithErrorBoundary gameName="Snake">
 *     <SnakeGame ... />
 *   </WithErrorBoundary>
 */
export function WithErrorBoundary({
  gameName,
  children,
}: {
  gameName?: string;
  children: React.ReactNode;
}) {
  return <ErrorBoundary gameName={gameName}>{children}</ErrorBoundary>;
}
