import Footer from "@/components/client/Footer";
import Header from "@/components/client/Header";
import { SessionProvider } from "@/lib/session";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  icons: "/icon.svg",
  title: { default: "ClubGear", template: "%s | ClubGear" },
  description: "Check which club equipment is free and request to borrow it online.",
};

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased flex flex-col min-h-screen`}>
        <SessionProvider>
          <Suspense>
            <Header />
          </Suspense>
          <main className="flex-grow">
            <Suspense>{children}</Suspense>
          </main>
          <Footer />
          <Toaster position="top-center" richColors closeButton />
        </SessionProvider>
      </body>
    </html>
  );
}
