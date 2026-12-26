import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Arimo, Cousine, Tinos } from "next/font/google";
import "./globals.css";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { Providers } from "@/components/Providers";
import { AppShell } from "@/components/AppShell";
import { cssColorVariables } from "@/theme/tokens";

const sansFont = Arimo({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-sans",
  display: "swap",
});
const monoFont = Cousine({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-mono",
  display: "swap",
});
const displayFont = Tinos({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "2LLAZY",
  description: "Search Czech job boards in one place and track every application you send",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={`${sansFont.variable} ${monoFont.variable} ${displayFont.variable}`} style={cssColorVariables}>
      <body>
        <AppRouterCacheProvider>
          <Providers>
            <AppShell>{children}</AppShell>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
