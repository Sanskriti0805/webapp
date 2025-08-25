import type { Metadata } from "next";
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
            <body
              className={`${geistSans.variable} ${geistMono.variable} antialiased`}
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
