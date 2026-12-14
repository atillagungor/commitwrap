import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const title = "commitwrap: your GitHub year in review";
const description =
  "Enter a GitHub username and get your commit count, top languages, busiest day and longest streak as a shareable card. Runs entirely in your browser.";
const image = `${SITE_URL}/og.png`;

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title,
  description,
  openGraph: {
    type: "website",
    siteName: "commitwrap",
    url: SITE_URL,
    title,
    description,
    images: [
      { url: image, width: 1200, height: 630, alt: "A commitwrap card" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [image],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
