import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
    // After a deploy, an open tab may ask for page files that no longer exist.
    // Reload once to pick up the new build.
    const msg = String(error?.message ?? "");
    if (/dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError/i.test(msg)) {
      try {
        const key = "joy-chunk-reload";
        const last = Number(sessionStorage.getItem(key) ?? 0);
        if (Date.now() - last > 30_000) {
          sessionStorage.setItem(key, String(Date.now()));
          window.location.reload();
        }
      } catch { /* ignore */ }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-dvh flex-col items-center justify-center gap-5 px-8 text-center">
          <h1 className="font-display text-xl font-bold">The app hit an error</h1>
          <p className="text-sm text-muted">Your answers are saved. Reload to continue.</p>
          <button onClick={() => window.location.reload()} className="btn-primary">Reload</button>
          <p className="max-w-[300px] break-all font-mono text-xs text-muted">{this.state.error?.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}
