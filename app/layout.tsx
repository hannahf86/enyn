import type { Metadata } from "next";
import { Maven_Pro } from "next/font/google";
import "./globals.css";

const maven = Maven_Pro({ variable: "--font-maven", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Enyn",
  description: "Your independent studio.",
};

/**
 * Dark, and only dark, for now.
 *
 * The light palette is still in globals.css, measured and ready — it is
 * applied by `data-theme="light"`, and the only thing that ever set that
 * was the switch in the sidebar, which has gone until the customisation
 * work is picked up properly.
 *
 * The cookie reader that used to live here went with it on purpose:
 * left in, it would keep honouring a choice nobody can change any more,
 * so anyone who had picked light would be stuck in it.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={`${maven.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans text-body">{children}</body>
    </html>
  );
}
