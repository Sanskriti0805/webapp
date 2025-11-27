import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import ReduxProvider from "@/components/ReduxProvider";
import { AppointmentProvider } from "@/context/AppointmentContext";
import { Toaster } from "@/components/ui/sonner";
import DemoSecretGate from "@/components/DemoSecretGate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Clinix - Healthcare Appointment Booking",
  description:
    "Quick and easy appointment booking with healthcare professionals",
  icons: {
    icon: [
      {
        url: "/favicon.svg?v=2",
        type: "image/svg+xml",
      },
      {
        url: "/favicon.ico?v=2",
        sizes: "any",
      },
    ],
    other: [
      {
        rel: "mask-icon",
        url: "/favicon.svg?v=2",
        color: "#1A5FFC",
      },
    ],
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Clinix",
  },
};

export const viewport: Viewport = {
  themeColor: "#1A5FFC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <ReduxProvider>
        <AppointmentProvider>
          <html lang="en" suppressHydrationWarning>
            <head>
              <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2" />
              <link rel="icon" type="image/x-icon" href="/favicon.ico?v=2" />
              <link rel="mask-icon" href="/favicon.svg?v=2" color="#1A5FFC" />
            </head>
            <body
              className={`${geistSans.variable} ${geistMono.variable} antialiased`}
              suppressHydrationWarning
            >
              <DemoSecretGate>
                {children}
              </DemoSecretGate>
              <Toaster />
            </body>
          </html>
        </AppointmentProvider>
      </ReduxProvider>
    </ClerkProvider>
  );
}
