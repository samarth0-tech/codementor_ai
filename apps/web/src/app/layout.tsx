import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { LayoutShell } from "@/components/shell/layout-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CodeMentor AI", template: "%s | CodeMentor AI" },
  description: "AI-powered coding interview and assessment platform",
};

const themeInitScript = `
(function() {
  try {
    var pref = localStorage.getItem("cm-theme");
    var dark = pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-app text-fg">
        <Providers>
          <LayoutShell>{children}</LayoutShell>
        </Providers>
      </body>
    </html>
  );
}
