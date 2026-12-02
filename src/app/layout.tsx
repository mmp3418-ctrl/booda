import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { DataProvider } from "@/context/data-context";
import { UiProvider } from "@/context/ui-context";
import "./globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-plex-arabic",
});

export const metadata: Metadata = {
  title: "لوحة تحكم البورصة | Stock Admin Dashboard",
  description: "Standalone admin dashboard for the financial & stock market platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className={plexArabic.variable}>
      <body className={plexArabic.className}>
        <UiProvider>
          <DataProvider>{children}</DataProvider>
        </UiProvider>
      </body>
    </html>
  );
}
