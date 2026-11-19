import { Component, type ErrorInfo, type ReactNode } from 'react';
import { sq } from '@kopeja/shared';
import { LogoMark } from '@/components/icons';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}

/** Last line of defence: an unexpected error shows a friendly Albanian screen instead of a blank page. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-dvh place-items-center bg-background px-5 text-center">
        <div className="max-w-md">
          <LogoMark className="mx-auto size-14" />
          <h1 className="mt-6 font-heading text-2xl font-semibold text-forest-900">{sq.app.errorBoundary.title}</h1>
          <p className="mt-2 text-muted-foreground">
            {sq.app.errorBoundary.description}
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button size="lg" onClick={() => window.location.reload()}>
              {sq.app.errorBoundary.reload}
            </Button>
            <Button size="lg" variant="outline" onClick={() => window.location.assign('/paneli')}>
              {sq.app.errorBoundary.home}
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
