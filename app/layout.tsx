import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Toast } from "@/components/Toast";
import "./globals.css";

const font = Familjen_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font", display: "swap" });
const description = "Men's shirts, kurtas, trousers and watches. Choose your size and order on WhatsApp.";
export const metadata: Metadata = {
  metadataBase: new URL("https://project-1.abdhulhadhi70.workers.dev"),
  title: { default: "Outfitsing: men's clothing and watches", template: "%s, Outfitsing" },
  description,
  openGraph: { title: "Outfitsing", description, images: [{ url: "/share.jpg", width: 1200, height: 630 }], type: "website" },
};
export const viewport: Viewport = { themeColor: "#03292c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={font.variable}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Toast />
      </body>
    </html>
  );
}
