import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VRShop1 – Admin Panel",
  description: "B2C + B2B Mobile Spare Parts E-Commerce Admin & API Platform",
  icons: {
    icon: "/vr-logo.png",
    shortcut: "/vr-logo.png",
    apple: "/vr-logo.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
