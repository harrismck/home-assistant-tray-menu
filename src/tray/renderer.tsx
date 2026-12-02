import React, { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider, useQueryErrorResetBoundary } from '@tanstack/react-query';
import '../i18next';
import { ErrorBoundary } from 'react-error-boundary';
import { SettingsProvider } from '../utils/use-settings';
import { registerSendHeightCallback } from './send-height';
import App from './app';

// this element does 100% exist
// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
const container = window.document.getElementById('app')!;

const root = createRoot(container);

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      suspense: true,
    },
  },
});

function Fallback() {
  const { reset } = useQueryErrorResetBoundary();
  // Self-contained styling: this renders outside the app's theme provider, so
  // it must not depend on the CSS variables the app sets at runtime.
  return (
    <div
      style={{
        margin: 12,
        padding: 16,
        borderRadius: 8,
        background: '#2b2b2b',
        color: '#f2f2f2',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 13,
        lineHeight: 1.45,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ fontWeight: 600 }}>Cannot reach Home Assistant</div>
      <div style={{ opacity: 0.75, fontSize: 12 }}>
        Check your network connection and API settings (right-click the tray icon and open Settings).
      </div>
      <button
        onClick={() => reset()}
        type="button"
        style={{
          alignSelf: 'flex-start',
          padding: '6px 12px',
          borderRadius: 6,
          border: 'none',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 500,
          background: '#3b82f6',
          color: '#ffffff',
        }}
      >
        Retry
      </button>
    </div>
  );
}

root.render(
  <QueryClientProvider client={queryClient}>
    <ErrorBoundary
      fallbackRender={Fallback}
    >
      <Suspense
        fallback="Loading"
      >
        <SettingsProvider>
          <App />
        </SettingsProvider>
      </Suspense>
    </ErrorBoundary>
  </QueryClientProvider>,
);

registerSendHeightCallback();
