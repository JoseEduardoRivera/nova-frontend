import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getSite } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dynamic Page Renderer",
  description: "A JSON-driven page builder: every section is rendered from data.json.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const site = getSite();
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Navbar site={site} />
        {children}
        <Footer site={site} />
      </body>
    </html>
  );
}
