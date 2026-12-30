import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "CloudWise — Service-Model & Cost Advisor",
  description:
    "Interactive cloud architecture advisor, ABES Cloud cost comparator, and 24-hour elasticity simulator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-5 mt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              <span className="font-semibold text-slate-700">CloudWise</span> · Problem 2 ·
              ABES Cloud Rate Card (simulated pricing, zero real charges)
            </p>
            <p>
              Target utilisation 70% · Min 1 instance · 1h scale-up delay · 30-day month
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
