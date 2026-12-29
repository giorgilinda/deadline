import React from "react";
import type { Metadata, Viewport } from "next";
import "../styles/globals.css";
import "./app.css";
import { APP_NAME, APP_DESCRIPTION, APP_EMOJI } from "@/utils/constants";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  appleWebApp: { capable: true, statusBarStyle: "default", title: APP_NAME },
  icons: {
    icon: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${APP_EMOJI}</text></svg>`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <body>
        <main className="page">
          <h1>
            {APP_NAME} <small>prototipo</small>
          </h1>
          {children}
        </main>
      </body>
    </html>
  );
}
