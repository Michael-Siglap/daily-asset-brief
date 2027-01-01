import BottomNav from "@/components/BottomNav";
import FloatingTopBar from "@/components/FloatingTopBar";
import GlobalModals from "@/components/GlobalModals";
import LayoutContent from "@/components/LayoutContent";
import Sidebar from "@/components/Sidebar";
import { ToastContainer } from "@/components/Toast";
import { PortfolioProvider } from "@/context/PortfolioContext";
import { SettingsProvider } from "@/context/SettingsContext";
import { ToastProvider } from "@/context/ToastContext";
import { UIProvider } from "@/context/UIContext";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Daily Asset Brief",
  description:
    "Your personalized morning briefing for stocks, crypto, commodities & more",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Asset Brief",
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#09090b",
};

// Applies the saved theme before first paint. SettingsContext keeps it in sync afterwards.
const themeScript = `(function(){try{var t=(JSON.parse(localStorage.getItem("dab_settings"))||{}).theme;if(t==="light"||(t==="system"&&!matchMedia("(prefers-color-scheme: dark)").matches)){var c=document.documentElement.classList;c.remove("dark");c.add("light")}}catch(e){}})()`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${sans.variable} ${mono.variable} font-sans bg-zinc-950 text-white antialiased`}
      >
        <ToastProvider>
          <UIProvider>
            <SettingsProvider>
              <PortfolioProvider>
                <div className="flex min-h-screen">
                  <Sidebar />
                  <FloatingTopBar />
                  <LayoutContent>{children}</LayoutContent>
                </div>
                <BottomNav />
                <GlobalModals />
                <ToastContainer />
              </PortfolioProvider>
            </SettingsProvider>
          </UIProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
