import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "commitwrap",
  description:
    "Your GitHub year in review. Enter a username and get a shareable stats card.",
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
