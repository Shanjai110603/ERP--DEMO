'use client';

import * as React from 'react';
import { AlertTriangle, RefreshCw, Home, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: ErrorProps) {
  React.useEffect(() => {
    console.error('Captured application client error:', error);

    // If it's a ChunkLoadError caused by Next.js rebuild/redeploy, auto-reload once to fetch fresh assets
    const isChunkError =
      error.message?.includes('ChunkLoadError') ||
      error.message?.includes('Loading chunk') ||
      error.message?.includes('Failed to fetch dynamically imported module');

    if (isChunkError) {
      const lastReload = sessionStorage.getItem('last_chunk_reload');
      const now = Date.now();
      if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
        sessionStorage.setItem('last_chunk_reload', now.toString());
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-slate-200 p-8 text-center space-y-6">
        <div className="mx-auto w-14 h-14 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
          <AlertTriangle className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Temporary Session Interruption
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            The module encountered a temporary client-side state issue or fresh application assets were deployed.
          </p>
          {error?.message && (
            <div className="mt-2 p-2.5 bg-slate-50 rounded border border-slate-200 text-left font-mono text-[11px] text-slate-700 max-h-24 overflow-auto">
              {error.message}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => window.location.reload()}
            className="bg-slate-900 hover:bg-black text-white font-semibold text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Reload Page
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => reset()}
            className="border-slate-300 hover:bg-slate-50 font-semibold text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1.5 text-blue-600" />
            Try Again
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => (window.location.href = '/')}
            className="text-slate-600 hover:text-slate-900 font-semibold text-xs"
          >
            <Home className="h-3.5 w-3.5 mr-1.5" />
            Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
