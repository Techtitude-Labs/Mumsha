import type { Metadata, Viewport } from "next";
import { Archivo, Fjalla_One, Saira } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { getSettings } from "@/server/settings";
import "./globals.css";

const saira = Saira({ variable: "--font-saira", subsets: ["latin"] });
// Used on the shop and product pages.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const fjalla = Fjalla_One({ variable: "--font-fjalla", subsets: ["latin"], weight: "400" });

// Stock levels, prices and settings must always be current.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { shopName } = await getSettings();
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: `${shopName} | Jerseys in Sri Lanka`, template: `%s | ${shopName}` },
    openGraph: { siteName: shopName, type: "website", locale: "en_LK" },
    description: `Shop club and national team jerseys from ${shopName}. Enquire and order on WhatsApp, with delivery across Sri Lanka.`,
  };
}

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${saira.variable} ${fjalla.variable} ${archivo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
