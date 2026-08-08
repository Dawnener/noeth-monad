import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

const title = "NoETH Monad — Bridge USDC without source-chain ETH";
const description = "Preview a solver-sponsored USDC route from Base to Monad and arrive with native MON for your first transaction.";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const metadataBase = new URL(`${protocol}://${host}`);
  const image = new URL("/og.png", metadataBase).toString();

  return {
    metadataBase,
    title,
    description,
    authors: [{ name: "Dawnener" }],
    creator: "Dawnener",
    publisher: "Dawnener",
    robots: { index: false, follow: false },
    other: { copyright: "© 2026 Dawnener. All rights reserved." },
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
    openGraph: { title, description, type: "website", images: [{ url: image, width: 1536, height: 1024 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
