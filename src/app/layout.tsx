import type { Metadata } from "next";
import "@fontsource/noto-serif/400.css";
import "@fontsource/noto-serif/400-italic.css";
import "@fontsource/noto-serif/700.css";
import "@fontsource/noto-serif/700-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "X4 EPUB Preview",
  description: "Preview EPUB books as they will render on the Xteink X4 with CrossPoint firmware.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-screen flex flex-col bg-zinc-50 text-zinc-900 overflow-hidden">
        {children}
      </body>
    </html>
  );
}
