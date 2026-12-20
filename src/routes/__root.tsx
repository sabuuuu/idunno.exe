/// <reference types="vite/client" />
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as React from "react";
import { Toaster } from "react-hot-toast";
import { DefaultCatchBoundary } from "~/components/DefaultCatchBoundary";
import { NotFound } from "~/components/NotFound";
import { Desktop } from "~/components/desktop/Desktop";
import { healthCheck } from "~/server/health";
import { getSessionUserServerFn } from "~/server/auth";
import appCss from "~/styles/app.css?url";
import { seo } from "~/utils/seo";

const SW_REGISTER_SCRIPT =
  "if ('serviceWorker' in navigator) { window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); }); }";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#8a4853" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Idonnu" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      ...seo({
        title: "Idonnu — find something worth watching",
        description:
          "Answer five questions. Get one perfect recommendation. No scrolling required.",
      }),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      {
        rel: "preconnect",
        href: "https://fonts.googleapis.com",
      },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Space+Mono:ital,wght@0,400;0,700;1,400&family=VT323&family=DM+Sans:wght@400;500;700&display=swap",
      },
    ],
  }),
  loader: async () => {
    const [, user] = await Promise.all([healthCheck(), getSessionUserServerFn()]);
    return { user };
  },
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
});

function RootDocument({ children: _children }: { children: React.ReactNode }) {
  const loaderData = Route.useLoaderData();
  // Create QueryClient per render root so SSR never leaks session data across requests.
  const [queryClient] = React.useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: 1, staleTime: 60_000 },
        mutations: { retry: 0 },
      },
    });
    if (loaderData) {
      client.setQueryData(["session-user"], loaderData.user);
    }
    return client;
  });
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <Desktop>
            <Outlet />
          </Desktop>
          <Toaster
            position="bottom-center"
            toastOptions={{
              style: {
                fontFamily: "'Space Mono', monospace",
                fontSize: "12px",
                border: "2px solid var(--vapor-rose)",
                boxShadow: "4px 4px 0px var(--vapor-rose)",
                borderRadius: "0",
                background: "var(--background)",
                color: "var(--foreground)",
              },
            }}
          />
        </QueryClientProvider>
        <script dangerouslySetInnerHTML={{ __html: SW_REGISTER_SCRIPT }} />
        <Scripts />
      </body>
    </html>
  );
}
