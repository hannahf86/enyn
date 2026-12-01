import type { Metadata } from "next";
import { Maven_Pro } from "next/font/google";
import "./globals.css";

const maven = Maven_Pro({ variable: "--font-maven", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Enyn",
  description: "Your independent studio.",
};

/**
 * Decide the theme before the browser paints.
 *
 * A cookie read on the server would make every page dynamic, and a
 * client component that reads it after hydration shows the wrong theme
 * for one frame. An inline script runs while the HTML is still being
 * parsed, so there is nothing to flash.
 *
 * Their choice wins; failing that, whatever their system asks for;
 * failing that, dark, which is what the workspace defaults to.
 */
const THEME_SCRIPT = `try{
var m=document.cookie.match(/(?:^|; )enyn-theme=(light|dark)/);
document.documentElement.dataset.theme=m?m[1]
 :(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={`${maven.variable} h-full antialiased`}
      // The script below sets data-theme before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full font-sans text-body">{children}</body>
    </html>
  );
}
