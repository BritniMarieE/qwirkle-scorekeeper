import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { GameProvider } from "@/components/GameProvider";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Qwirkle Scorekeeper",
  description:
    "Matte dark-mode Qwirkle scorekeeper built for evening game nights — track turns, stack Qwirkles, celebrate wins, and view player stats.",
  applicationName: "Qwirkle Scorekeeper",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Qwirkle",
  },
  icons: {
    icon: [
      { url: `${basePath}/icon.svg`, type: "image/svg+xml" },
      { url: `${basePath}/icons/icon-192.png`, sizes: "192x192", type: "image/png" },
    ],
    apple: `${basePath}/icons/apple-touch-icon.png`,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#121214",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} bg-[#121214] text-[#F4F4F6] antialiased`}
      style={{ colorScheme: "dark" }}
    >
      <body className="min-h-dvh bg-[#121214] text-[#F4F4F6] overflow-x-hidden">
        <ServiceWorkerRegister />
        <GameProvider>{children}</GameProvider>
      </body>
    </html>
  );
}
