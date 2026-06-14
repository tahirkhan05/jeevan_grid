import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useNetwork } from "@/hooks/useNetwork";

import appCss from "../styles.css?url";

function NetworkBanner() {
  const { isOnline } = useNetwork();
  return (
    <div
      className={`fixed top-0 inset-x-0 z-50 flex items-center justify-center gap-2 py-1.5 text-xs font-medium transition-all duration-500 ${
        isOnline
          ? "translate-y-[-100%] opacity-0 pointer-events-none"
          : "translate-y-0 opacity-100"
      }`}
      style={{ background: "oklch(0.62 0.2 25 / 92%)", color: "#fff", backdropFilter: "blur(8px)" }}
    >
      <WifiOff className="h-3.5 w-3.5" />
      You're offline — some features may be limited
    </div>
  );
}

function TollFreeButton() {
  return (
    <a
      href="tel:+15863254578"
      aria-label="Call Jeevan helpline +1 586-325-4578"
      className="fixed bottom-6 right-6 z-50 group flex items-center gap-2"
    >
      {/* pulse ring */}
      <span
        className="absolute inset-0 rounded-full bg-green-400/40 animate-pulse-ring"
        aria-hidden="true"
      />
      <span className="glass-strong relative flex items-center gap-2.5 rounded-full px-4 py-3 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.04] active:scale-[0.97]">
        {/* phone icon SVG inline for zero-dependency */}
        <svg
          className="h-4 w-4 text-green-700 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 5.5C3 14.613 9.387 21 18.5 21l.5-.001a2 2 0 001.914-1.43l.8-2.8a2 2 0 00-1.152-2.378l-2.4-.96a2 2 0 00-2.189.512l-.83.83A11.946 11.946 0 018.83 8.556l.83-.83a2 2 0 00.512-2.189l-.96-2.4A2 2 0 006.834 2H4a1 1 0 00-.993.887L3 3v2.5z"
          />
        </svg>
        <span className="text-xs font-semibold text-green-800 whitespace-nowrap">
          1586-325-4578
        </span>
        <span className="text-[10px] text-green-700/70 whitespace-nowrap hidden sm:inline">
          Free helpline
        </span>
      </span>
    </a>
  );
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass max-w-md rounded-3xl p-10 text-center">
        <h1 className="text-6xl font-bold text-foreground">404</h1>
        <p className="mt-3 text-muted-foreground">Page not found.</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-jeevan px-5 py-2.5 text-sm font-medium text-green-900"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass max-w-md rounded-3xl p-10 text-center">
        <h1 className="text-lg font-semibold text-foreground">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-6 inline-flex items-center justify-center rounded-full bg-jeevan px-5 py-2.5 text-sm font-medium text-green-900"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Jeevan — Rural Healthcare" },
      { name: "description", content: "AI-powered rural healthcare screening and support." },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const routerState = useRouterState();
  const isGovt = routerState.location.pathname.startsWith("/government");
  return (
    <QueryClientProvider client={queryClient}>
      <NetworkBanner />
      <Outlet />
      {!isGovt && <TollFreeButton />}
    </QueryClientProvider>
  );
}
