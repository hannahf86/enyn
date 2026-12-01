import type { Metadata } from "next";
import { Maven_Pro } from "next/font/google";
import "./globals.css";

const maven = Maven_Pro({ variable: "--font-maven", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Enyn",
  description: "Your independent studio.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${maven.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-body">{children}</body>
    </html>
  );
}
