import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "🅿️ ParkWise — Campus Parking Enforcement",
  description:
    "Campus parking enforcement and appeals platform for college students, staff, reviewers, and vehicle owners.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 antialiased">{children}</body>
    </html>
  );
}
