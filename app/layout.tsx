import type { Metadata } from "next";
import { exhibition } from "../content/artworks";
import "./globals.css";

function resolveMetadataBase(): URL {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (configured) {
    try {
      return new URL(configured);
    } catch {
      /* Fall back to local origin when env var is malformed. */
    }
  }
  return new URL("http://localhost:3000");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: exhibition.title,
  description: exhibition.description,
  openGraph: {
    title: exhibition.title,
    description: exhibition.description,
    type: "website",
    locale: "zh_CN",
    siteName: exhibition.title,
  },
  twitter: {
    card: "summary_large_image",
    title: exhibition.title,
    description: exhibition.description,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
