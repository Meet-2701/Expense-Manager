import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { TabBar } from "@/components/tab-bar";
import { APP_ICON, APP_NAME, APP_TITLE } from "@/lib/app-env";

const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
  display: "swap",
});

export const metadata: Metadata = {
  title: APP_TITLE,
  description: "A quiet ledger of what goes out and what comes in.",
  appleWebApp: {
    capable: true,
    title: APP_NAME,
  },
  icons: {
    icon: [{ url: APP_ICON, type: "image/png" }],
    shortcut: APP_ICON,
    apple: APP_ICON,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f5f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1113" },
  ],
};

/** Applies the saved theme before first paint, so there is no flash. */
const themeScript = `(function(){try{var s=localStorage.getItem("theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={schibsted.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <main className="mx-auto w-full max-w-[620px] px-5 pb-28 pt-6 md:pb-16">
          {children}
        </main>
        <TabBar />
      </body>
    </html>
  );
}
